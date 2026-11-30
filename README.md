# Pompompurin Café

An unofficial CPS 5745 classroom project by Karina Ponze. The café uses ModelNet40 chairs as visual inspiration and a historical IKEA Saudi Arabia catalog to explore furniture budgets. The ModelNet chair IDs and IKEA item IDs belong to separate datasets.

## Run locally

```sh
python -m pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:5000. Select a chair and drag to rotate. The category selector and optional maximum price apply to both charts. Hover or tab to a bar for its exact value and listing count. The 2,000+ SAR bin includes all higher prices.

## Deploy Flask

On a CPU host that supports Python web services, upload the app or place the project in a repository. Set the build command to `pip install -r requirements.txt` and the start command to `gunicorn --bind 0.0.0.0:$PORT app:app`. Point the service root to the folder containing `app.py`. Check the public page, mesh switching, chart filtering, and the JSON routes before submitting the URL.

## Routes

- `/` serves the café and locally bundled Three.js and D3 assets.
- `/api/meshes` returns the manifest, measurements, and min/max bounds.
- `/api/meshes/<model_id>` returns one real indexed triangle mesh.
- `/api/furniture` returns cleaned listings and cleaning counts.

Three.js centers and scales a display copy for the orbit camera. Measurements come from the original exported coordinates. D3 groups the filtered records by category to calculate medians and counts records in fixed price bands.

## Mesh source

[Instructor ModelNet40 folder](https://drive.google.com/drive/folders/1i8I1LW76CKk8ZkmxFJRdoC1e-qOMSxCi). The bundled JSON comes from the five source OFF files downloaded in the notebook. Original filenames, individual links, byte counts, and SHA-256 checksums are in `data/mesh_manifest.json`. Spans use source model-coordinate units and areas use squared model-coordinate units.

## Furniture data

- [Ahmed K. Allam, IKEA Furniture on Kaggle](https://www.kaggle.com/datasets/ahmedkallam/ikea-sa-furniture-web-scraping), catalog dated April 20, 2020. Kaggle records version 2 and lists the license as “Other (specified in description).” The description links the original IKEA catalog and supplies no further license terms.
- [TidyTuesday mirror and data dictionary](https://github.com/rfordatascience/tidytuesday/tree/main/data/2020/2020-11-03), CSV accessed November 30, 2026. The downloaded Kaggle v2 CSV and the mirror have identical SHA-256 hashes. The file contains 3,694 records. Kaggle's description lists 2,962 rows, so this analysis uses the count measured from the file. The exact input hash and column list are in `data/furniture.json`.
- Input columns include an unnamed index, item_id, name, category, price, old_price, sellable_online, link, other_colors, short_description, designer, depth, height, and width. The app retains item_id, name, category, and price. Prices are SAR. Unused size fields are centimeters.
- Retained Chairs, Café furniture, Bar furniture, and Outdoor furniture. Trimmed strings, parsed price as a number, and screened for missing IDs, nonpositive or nonfinite prices, and repeated category plus item ID. The four categories supplied 770 rows and all 770 passed. Category totals count catalog listings within each category.

Reproduce the cleaning with:

```sh
curl -fsSL https://raw.githubusercontent.com/rfordatascience/tidytuesday/main/data/2020/2020-11-03/ikea.csv -o ikea.csv
python prepare_data.py ikea.csv
```

## Findings

1. Chair 0866 has 2,864 imported triangles versus 688 in Chair 0884, roughly 4.16 times as many. Its Z span is about 30.84 model units versus 41.00 in Chair 0884.
2. Among the four displayed categories, Outdoor furniture has the lowest unfiltered median at 313.70 SAR across 216 listings. Bar furniture has the highest at 445 SAR across 47 listings.
3. With a maximum of 500 SAR, 251 of 481 Chair listings qualify, or 52.2%. In Café furniture, 17 of 26 qualify, or 65.4%. The percentages describe this catalog snapshot.

## AI collaboration note draft

AI suggested keeping both charts linked to a shared category and maximum-price filter. For verification, the number of chair listings priced at 500 SAR or less was independently counted from the cleaned CSV records and compared with the browser result of 251. The shared filter was retained. Review and describe the check you personally ran before submitting.

## Sanrio fan corner

`/api/sanrio` serves 69 rank records. The [Kaggle source](https://www.kaggle.com/datasets/alyahh/sanrio-character-rankings-top-10-19862024), marked MIT on Kaggle and downloaded November 30, 2026, contains 390 top-ten entries for 1986–2024. From those entries the app keeps Year, Rank, and Character Name for Hello Kitty (39) and Pompompurin (26). Four rows extend the series using Sanrio's official [2025](https://www.sanrio.co.jp/special/characterranking/2025/en/result/) and [2026](https://www.sanrio.co.jp/special/characterranking/2026/en/result/) overall results. The chart shows ordinal rank, with breaks wherever a character is absent from the top ten. This section supplements the café furniture analysis.
