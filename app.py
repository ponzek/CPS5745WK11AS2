import csv
import json
from pathlib import Path

from flask import Flask, abort, jsonify, send_from_directory

app = Flask(__name__)
DATA = Path(__file__).parent / "data"
manifest = json.loads((DATA / "mesh_manifest.json").read_text())
bounds = {row["model_id"]: row for row in json.loads((DATA / "mesh_bounds.json").read_text())}
with (DATA / "mesh_summary.csv").open(newline="") as stream:
    summary = {row["model_id"]: row for row in csv.DictReader(stream)}
catalog = {row["model_id"]: {**row, **summary[row["model_id"]], **bounds[row["model_id"]]} for row in manifest}

@app.get("/")
def home():
    return app.send_static_file("index.html")

@app.get("/api/meshes")
def meshes():
    return jsonify(list(catalog.values()))

@app.get("/api/meshes/<model_id>")
def geometry(model_id):
    if model_id not in catalog:
        abort(404)
    return send_from_directory(DATA, catalog[model_id]["geometry"], mimetype="application/json")

@app.get("/api/furniture")
def furniture():
    return send_from_directory(DATA, "furniture.json", mimetype="application/json")

@app.get("/api/sanrio")
def sanrio():
    return send_from_directory(DATA, "sanrio.json", mimetype="application/json")

@app.get("/api/modelnet")
def modelnet():
    return send_from_directory(DATA, "modelnet_classes.json", mimetype="application/json")


if __name__ == "__main__":
    app.run(port=5000, debug=False)
