#!/usr/bin/env python3
"""Count the Box: a point-supervised density-map counting model.

Each labeled photo has one dot per item (apple, orange, pear, banana, milk
carton). The model learns a "crowd map" per class at 1/8 of the photo's
resolution; summing a class's map gives that class's count. Unlike a box
detector, it doesn't need to see an item's whole outline, which is what
breaks down in piles.

  backbone  YOLO11s's first 11 layers, pretrained on COCO (frozen at first)
  head      ours: a small top-down feature pyramid over strides 8/16/32,
            ending in 5 non-negative density channels at stride 8
  targets   each dot becomes a small Gaussian at stride 8 that sums to 1
  loss      pixel MSE on the maps + L1 on each class's total count

Usage
  python countthebox/counter.py split  --data DIR
  python countthebox/counter.py train  --data DIR --out runs/ctb [--epochs 80]
  python countthebox/counter.py eval   --data DIR --weights runs/ctb/best.pt
  python countthebox/counter.py predict --weights runs/ctb/best.pt photo.jpg ...

DIR holds images/<photo_id>.jpg, meta.csv (from export_photos.py),
labels.json ({photo_id: {"status": "done"|"skip", "dots": [{c,x,y}]}}, x and y in
0..1) and, after `split`, split.json. predots.json, if present, is the
off-the-shelf baseline that eval compares against.
"""
import argparse, csv, json, math, os, random, sys
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image, ImageEnhance

CLASSES = ["apple", "orange", "pear", "banana", "milk"]
STRIDE = 8
LONG_SIDE = 768          # photos are ~1400px; 768 keeps items 15-60px across
SIGMA = 1.0              # Gaussian width, in stride-8 cells
DENSITY_SCALE = 100.0    # maps are tiny numbers; scale them so MSE has signal


# ---------------------------------------------------------------- model
class Counter(nn.Module):
    def __init__(self, weights="yolo11s.pt", width=128):
        super().__init__()
        from ultralytics import YOLO
        self.backbone = nn.ModuleList(list(YOLO(weights).model.model[:11]))
        self.lat3 = nn.Conv2d(256, width, 1)
        self.lat4 = nn.Conv2d(256, width, 1)
        self.lat5 = nn.Conv2d(512, width, 1)
        self.smooth4 = self._block(width, width)
        self.smooth3 = self._block(width, width)
        self.out = nn.Sequential(self._block(width, 64), nn.Conv2d(64, len(CLASSES), 1))
        # Start every cell near zero: softplus(0) is 0.69 per cell, which over a
        # 96x72 map is thousands of phantom items. softplus(-9) is ~1e-4.
        nn.init.constant_(self.out[-1].bias, -9.0)
        nn.init.normal_(self.out[-1].weight, std=1e-3)
        self.freeze_backbone(True)

    @staticmethod
    def _block(i, o):
        return nn.Sequential(nn.Conv2d(i, o, 3, padding=1), nn.BatchNorm2d(o), nn.SiLU())

    def freeze_backbone(self, frozen):
        for p in self.backbone.parameters():
            p.requires_grad = not frozen
        self.backbone_frozen = frozen

    def forward(self, x):
        feats = {}
        ctx = torch.no_grad() if self.backbone_frozen else torch.enable_grad()
        with ctx:
            for i, layer in enumerate(self.backbone):
                x = layer(x)
                if i in (4, 6, 10):
                    feats[i] = x
        p5 = self.lat5(feats[10])
        p4 = self.smooth4(self.lat4(feats[6]) + F.interpolate(p5, size=feats[6].shape[-2:], mode="nearest"))
        p3 = self.smooth3(self.lat3(feats[4]) + F.interpolate(p4, size=feats[4].shape[-2:], mode="nearest"))
        return F.softplus(self.out(p3))          # [B, 5, H/8, W/8], never negative


# ---------------------------------------------------------------- data
def load(data):
    meta = {r["photo_id"]: r for r in csv.DictReader(open(os.path.join(data, "meta.csv")))}
    labels = json.load(open(os.path.join(data, "labels.json")))
    usable = {k: v for k, v in labels.items() if v.get("status") == "done" and k in meta}
    return meta, usable


def resize_dims(w, h):
    s = LONG_SIDE / max(w, h)
    # round to a multiple of 32 so every backbone stage divides evenly
    return max(32, int(round(w * s / 32)) * 32), max(32, int(round(h * s / 32)) * 32)


def density_target(dots, W, H):
    """One Gaussian per dot at stride 8, each summing to exactly 1."""
    gw, gh = W // STRIDE, H // STRIDE
    t = np.zeros((len(CLASSES), gh, gw), np.float32)
    r = int(math.ceil(3 * SIGMA))
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
    for d in dots:
        if d["c"] not in CLASSES:
            continue
        cx, cy = d["x"] * gw - 0.5, d["y"] * gh - 0.5
        ix, iy = int(round(cx)), int(round(cy))
        g = np.exp(-((xx + ix - cx) ** 2 + (yy + iy - cy) ** 2) / (2 * SIGMA ** 2))
        x0, x1, y0, y1 = ix - r, ix + r + 1, iy - r, iy + r + 1
        gx0, gy0 = max(0, -x0), max(0, -y0)
        gx1, gy1 = g.shape[1] - max(0, x1 - gw), g.shape[0] - max(0, y1 - gh)
        if gx1 <= gx0 or gy1 <= gy0:
            continue
        g = g / g.sum()                       # mass of the whole kernel is 1 ...
        t[CLASSES.index(d["c"]), max(0, y0):min(gh, y1), max(0, x0):min(gw, x1)] += g[gy0:gy1, gx0:gx1]
    return t                                  # ... so a dot cut off at the edge counts a bit less, as it should


def to_tensor(im):
    a = np.asarray(im, np.float32) / 255.0
    return torch.from_numpy(a).permute(2, 0, 1)


class Photos(torch.utils.data.Dataset):
    def __init__(self, data, ids, labels, train):
        self.data, self.ids, self.labels, self.train = data, ids, labels, train

    def __len__(self):
        return len(self.ids)

    def __getitem__(self, k):
        pid = self.ids[k]
        im = Image.open(os.path.join(self.data, "images", pid + ".jpg")).convert("RGB")
        dots = [dict(d) for d in self.labels[pid]["dots"]]
        if self.train:
            # random crop of 60-100% of each side, so piles appear at many scales
            w, h = im.size
            s = random.uniform(0.6, 1.0)
            cw, ch = int(w * s), int(h * s)
            x0, y0 = random.randint(0, w - cw), random.randint(0, h - ch)
            im = im.crop((x0, y0, x0 + cw, y0 + ch))
            dots = [{"c": d["c"], "x": (d["x"] * w - x0) / cw, "y": (d["y"] * h - y0) / ch} for d in dots]
            dots = [d for d in dots if 0 <= d["x"] < 1 and 0 <= d["y"] < 1]
            if random.random() < 0.5:
                im = im.transpose(Image.FLIP_LEFT_RIGHT)
                for d in dots:
                    d["x"] = 1 - d["x"]
            for enh in (ImageEnhance.Brightness, ImageEnhance.Contrast, ImageEnhance.Color):
                im = enh(im).enhance(random.uniform(0.75, 1.25))
        W, H = resize_dims(*im.size)
        im = im.resize((W, H), Image.BILINEAR)
        return to_tensor(im), torch.from_numpy(density_target(dots, W, H)), pid


# ---------------------------------------------------------------- split
def split(args):
    meta, usable = load(args.data)
    deliveries = sorted({meta[p]["delivery_id"] for p in usable})
    rng = random.Random(args.seed)
    rng.shuffle(deliveries)
    n_test = max(1, round(len(deliveries) * args.test_frac))
    test = set(deliveries[:n_test])
    out = {"seed": args.seed,
           "test": sorted(p for p in usable if meta[p]["delivery_id"] in test),
           "train": sorted(p for p in usable if meta[p]["delivery_id"] not in test)}
    json.dump(out, open(os.path.join(args.data, "split.json"), "w"), indent=1)
    print(f"{len(out['train'])} train photos, {len(out['test'])} test photos "
          f"({n_test} of {len(deliveries)} deliveries held out; split by delivery so no haul is in both)")


# ---------------------------------------------------------------- train
def counts_of(dmap):
    return dmap.sum(dim=(-1, -2))            # [B, 5]


def train(args):
    torch.manual_seed(args.seed); random.seed(args.seed); np.random.seed(args.seed)
    torch.set_num_threads(os.cpu_count() or 2)
    meta, labels = load(args.data)
    sp = json.load(open(os.path.join(args.data, "split.json")))
    ids = [p for p in sp["train"] if p in labels]
    rng = random.Random(args.seed); rng.shuffle(ids)
    n_val = max(1, len(ids) // 6)
    val_ids, train_ids = ids[:n_val], ids[n_val:]
    print(f"train {len(train_ids)}  val {len(val_ids)}  (test photos untouched)")
    tr = torch.utils.data.DataLoader(Photos(args.data, train_ids, labels, True), batch_size=1, shuffle=True)
    va = torch.utils.data.DataLoader(Photos(args.data, val_ids, labels, False), batch_size=1)

    model = Counter(args.backbone)
    head = [p for n, p in model.named_parameters() if not n.startswith("backbone.")]
    opt = torch.optim.AdamW(head, lr=args.lr, weight_decay=1e-4)
    os.makedirs(args.out, exist_ok=True)
    best, log = float("inf"), []
    for ep in range(1, args.epochs + 1):
        if ep == args.unfreeze_at:            # once the head has settled, let the last backbone stages adapt
            model.freeze_backbone(False)
            for p in model.backbone[:7].parameters():
                p.requires_grad = False
            opt.add_param_group({"params": [p for p in model.backbone[7:].parameters()], "lr": args.lr * 0.1})
            print("unfroze backbone stages 7-10")
        model.train()
        for m in model.backbone.modules():   # keep pretrained BatchNorm statistics fixed
            if isinstance(m, nn.BatchNorm2d):
                m.eval()
        tl = 0.0
        for x, t, _ in tr:
            pred = model(x)
            loss = F.mse_loss(pred * DENSITY_SCALE, t * DENSITY_SCALE) + 0.1 * F.l1_loss(counts_of(pred), counts_of(t))
            opt.zero_grad(); loss.backward(); opt.step()
            tl += loss.item()
        mae = evaluate(model, va)["mae_total"]
        log.append({"epoch": ep, "train_loss": tl / max(1, len(tr)), "val_mae_total": mae})
        print(f"epoch {ep:3d}  loss {tl / max(1, len(tr)):.4f}  val total-count MAE {mae:.2f}", flush=True)
        if mae < best:
            best = mae
            torch.save({"state": model.state_dict(), "classes": CLASSES, "backbone": args.backbone,
                        "epoch": ep, "val_mae_total": mae}, os.path.join(args.out, "best.pt"))
    json.dump(log, open(os.path.join(args.out, "log.json"), "w"), indent=1)
    print(f"best val total-count MAE {best:.2f}; weights in {args.out}/best.pt")


# ---------------------------------------------------------------- eval
@torch.no_grad()
def evaluate(model, loader, per_photo=None):
    model.eval()
    err, tot = [], []
    for x, t, pid in loader:
        p, g = counts_of(model(x))[0], counts_of(t)[0]
        err.append((p - g).abs().numpy()); tot.append(abs(p.sum().item() - g.sum().item()))
        if per_photo is not None:
            per_photo[pid[0]] = {"pred": dict(zip(CLASSES, p.tolist())), "true": dict(zip(CLASSES, g.round().tolist()))}
    err = np.array(err) if err else np.zeros((0, len(CLASSES)))
    return {"mae_total": float(np.mean(tot)) if tot else float("nan"),
            "mae_by_class": dict(zip(CLASSES, err.mean(0).tolist())) if len(err) else {},
            "within_1": float(np.mean(err.round() <= 1)) if len(err) else float("nan"),
            "within_2": float(np.mean(err.round() <= 2)) if len(err) else float("nan")}


def load_model(path):
    ck = torch.load(path, map_location="cpu", weights_only=False)
    m = Counter(ck.get("backbone", "yolo11s.pt"))
    m.load_state_dict(ck["state"])
    m.eval()
    return m


def eval_cmd(args):
    meta, labels = load(args.data)
    sp = json.load(open(os.path.join(args.data, "split.json")))
    ids = [p for p in sp["test"] if p in labels]
    model = load_model(args.weights)
    rows = {}
    ours = evaluate(model, torch.utils.data.DataLoader(Photos(args.data, ids, labels, False), batch_size=1), rows)
    report = {"test_photos": len(ids), "ours": ours}
    base_path = os.path.join(args.data, "predots.json")
    if os.path.exists(base_path):
        # Baseline: off-the-shelf detectors (YOLO11m COCO + YOLOE text prompts), counted box by box.
        base = {p["id"]: p for p in json.load(open(base_path))}
        e, tot = [], []
        for pid in ids:
            b = base.get(pid, {"dots": []})["dots"]
            bc = np.array([sum(d["c"] == c for d in b) for c in CLASSES], float)
            gc = np.array([sum(d["c"] == c for d in labels[pid]["dots"]) for c in CLASSES], float)
            e.append(np.abs(bc - gc)); tot.append(abs(bc.sum() - gc.sum()))
        e = np.array(e)
        report["off_the_shelf"] = {"mae_total": float(np.mean(tot)), "mae_by_class": dict(zip(CLASSES, e.mean(0).tolist())),
                                   "within_1": float(np.mean(e <= 1)), "within_2": float(np.mean(e <= 2))}
    report["per_photo"] = rows
    out = os.path.join(os.path.dirname(args.weights), "eval.json")
    json.dump(report, open(out, "w"), indent=1)
    for k in ("ours", "off_the_shelf"):
        if k in report:
            r = report[k]
            print(f"{k:14s} total-count MAE {r['mae_total']:.2f}   per-class within ±1: {100 * r['within_1']:.0f}%   "
                  + "  ".join(f"{c} {v:.2f}" for c, v in r["mae_by_class"].items()))
    print(f"on {len(ids)} held-out photos; full report in {out}")


def predict(args):
    model = load_model(args.weights)
    for path in args.photos:
        im = Image.open(path).convert("RGB")
        W, H = resize_dims(*im.size)
        with torch.no_grad():
            c = counts_of(model(to_tensor(im.resize((W, H), Image.BILINEAR))[None]))[0]
        print(path, {k: round(v, 1) for k, v in zip(CLASSES, c.tolist())})


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("split"); s.add_argument("--data", required=True); s.add_argument("--seed", type=int, default=7); s.add_argument("--test-frac", type=float, default=0.2)
    t = sub.add_parser("train"); t.add_argument("--data", required=True); t.add_argument("--out", default="runs/ctb")
    t.add_argument("--epochs", type=int, default=80); t.add_argument("--lr", type=float, default=1e-3)
    t.add_argument("--unfreeze-at", type=int, default=40); t.add_argument("--seed", type=int, default=7)
    t.add_argument("--backbone", default="yolo11s.pt")
    e = sub.add_parser("eval"); e.add_argument("--data", required=True); e.add_argument("--weights", required=True)
    p = sub.add_parser("predict"); p.add_argument("--weights", required=True); p.add_argument("photos", nargs="+")
    a = ap.parse_args()
    {"split": split, "train": train, "eval": eval_cmd, "predict": predict}[a.cmd](a)
