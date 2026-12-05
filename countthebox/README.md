# Count the Box

A model that counts the food in a Stock the Block delivery from its photo.

## How it works

Volunteers put one dot on every item in a delivery photo. `counter.py` learns a
"crowd map" for each kind of food (apple, orange, pear, banana, milk carton):
a heat map whose values add up to the number of items. Summing a map gives the
count. That holds up in piles, where items hide each other and a box detector
loses track.

- **Backbone:** the first 11 layers of YOLO11s, pretrained on COCO (Ultralytics).
- **Ours:** the counting head (a small feature pyramid ending in 5 density maps),
  the targets, the loss, the training loop and the evaluation.
- **Baseline:** off-the-shelf detectors (YOLO11m + YOLOE text prompts), counted box
  by box. `eval` reports both on the same held-out photos.

## Steps

1. `export_photos.py` pulls the public delivery photos (the GitHub Action runs it).
2. Photos were triaged by hand: scale readings, closed bags, fridge exteriors and
   any photo showing people are left out. 62 of 135 are usable.
3. Labeling happens in the Count the Box labeler (a shared page on claude.ai),
   starting from the baseline's guesses as dashed dots.
4. Labels are exported to `labels.json`, then:

```
python countthebox/counter.py split --data DATA      # holds out ~20% of deliveries, never trained on
python countthebox/counter.py train --data DATA --out runs/ctb
python countthebox/counter.py eval  --data DATA --weights runs/ctb/best.pt
```

## Rules

- Split by delivery, not by photo, so no haul is in both training and test.
- Only report accuracy measured on the held-out test photos.
- Photos with people in them are never labeled or published.
