#!/usr/bin/env python3
"""Export Stock the Block's public delivery photos for Count the Box.

Reads two Firestore collections that are already public on stocktheblock.com
(firestore.rules lets anyone read them, so no key or login is needed):

  publicLog/{deliveryId}   date, weightLbs, foods, status, school, site, photo(s)
  publicPhotos/{photoId}   dataUrl: the delivery photo as a base64 JPEG

A delivery's first photo has the delivery's id; extra photos are
"<deliveryId>_2", "<deliveryId>_3"... (see photoDocId in assets/portal.js).

Usage:  python countthebox/export_photos.py OUT_DIR
Writes: OUT_DIR/images/<photoId>.jpg and OUT_DIR/meta.csv (one row per photo).
Standard library only, so it runs anywhere, including a bare GitHub runner.
"""
import base64
import csv
import json
import os
import sys
import time
import urllib.parse
import urllib.request

BASE = ("https://firestore.googleapis.com/v1/projects/stock-the-block/"
        "databases/(default)/documents/")


def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return json.load(r)
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(2 ** i)


def value(f):
    """Firestore's REST API wraps every value in its type, e.g. {"integerValue": "3"}."""
    if not f:
        return None
    for k in ("stringValue", "booleanValue", "timestampValue"):
        if k in f:
            return f[k]
    if "integerValue" in f:
        return int(f["integerValue"])
    if "doubleValue" in f:
        return float(f["doubleValue"])
    return None


def list_docs(collection, page_size):
    token = None
    while True:
        q = {"pageSize": page_size}
        if token:
            q["pageToken"] = token
        j = get(BASE + collection + "?" + urllib.parse.urlencode(q))
        for d in j.get("documents", []):
            yield d["name"].rsplit("/", 1)[1], d.get("fields", {})
        token = j.get("nextPageToken")
        if not token:
            return


def delivery_of(photo_id):
    head, _, tail = photo_id.rpartition("_")
    return head if head and tail.isdigit() else photo_id


def main(out):
    img_dir = os.path.join(out, "images")
    os.makedirs(img_dir, exist_ok=True)

    log = {i: {k: value(v) for k, v in f.items()} for i, f in list_docs("publicLog", 300)}
    print(f"publicLog: {len(log)} deliveries")

    rows = []
    # Each photo document is up to ~850 KB, so ask for a few at a time.
    for pid, f in list_docs("publicPhotos", 8):
        url = value(f.get("dataUrl")) or ""
        if not url.startswith("data:image/jpeg;base64,"):
            continue
        with open(os.path.join(img_dir, pid + ".jpg"), "wb") as fh:
            fh.write(base64.b64decode(url.split(",", 1)[1]))
        did = delivery_of(pid)
        e = log.get(did, {})
        rows.append({
            "photo_id": pid, "delivery_id": did, "date": e.get("date"),
            "weight_lbs": e.get("weightLbs"), "foods": e.get("foods"),
            "status": e.get("status"), "school": e.get("school"),
            "site": e.get("site"), "region": e.get("region"),
        })

    rows.sort(key=lambda r: (r["date"] or "", r["photo_id"]))
    with open(os.path.join(out, "meta.csv"), "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()) if rows else ["photo_id"])
        w.writeheader()
        w.writerows(rows)
    print(f"publicPhotos: {len(rows)} photos from {len({r['delivery_id'] for r in rows})} deliveries")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "data")
