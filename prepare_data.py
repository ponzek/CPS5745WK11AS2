import csv
import hashlib
import json
import math
import sys
from pathlib import Path

GROUPS = {
    "Chairs",
    "Bar furniture",
    "Café furniture",
    "Outdoor furniture",
    "Tables & desks",
    "Sofas & armchairs",
    "Beds",
    "Wardrobes",
    "Bookcases & shelving units",
    "TV & media furniture",
}
source = Path(sys.argv[1])
seen = set()
items = []
with source.open(encoding="utf-8-sig", newline="") as stream:
    reader = csv.DictReader(stream)
    columns = reader.fieldnames
    raw = list(reader)
eligible = 0
for row in raw:
    category = row["category"].strip()
    if category not in GROUPS:
        continue
    eligible += 1
    item = row["item_id"].strip()
    try:
        price = float(row["price"])
    except ValueError:
        continue
    key = (category, item)
    if not item or not math.isfinite(price) or price <= 0 or key in seen:
        continue
    seen.add(key)
    items.append(dict(category=category, item_id=item, name=row["name"].strip(), price=price))
result = dict(rows=items, counts=dict(raw=len(raw), selected=eligible, retained=len(items)),
              source_columns=columns, sha256=hashlib.sha256(source.read_bytes()).hexdigest())
Path(__file__).with_name("data").joinpath("furniture.json").write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
print(result["counts"])
