# Pompompurin Café

An unofficial CPS 5745 classroom project by Karina Ponze. The café uses 17 ModelNet40 meshes across 10 furniture classes and the ModelNet40 metadata catalog alongside a historical IKEA Saudi Arabia catalog to explore furniture budgets. The ModelNet mesh IDs and IKEA item IDs belong to separate datasets.

## Run locally

```sh
python -m pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:5000. Select any 3D mesh and drag to rotate, or toggle **Auto-rotate**, switch **color swatches**, and save a PNG **Snapshot**. Use **Show in budget charts** or click a bar in **Median price by category** to filter the IKEA charts and jump to a matching 3D model, or use **Reset filters** to clear filters. Use the ModelNet40 class filter to switch between the 12 furniture classes and all 40 classes, and click any bold class bar to load its 3D model. Hover or tab to a bar for its exact values. The 2,000+ SAR bin includes all higher prices.

## Deploy Flask

On a CPU host that supports Python web services, upload the app or place the project in a repository. Set the build command to `pip install -r requirements.txt` and the start command to `gunicorn --bind 0.0.0.0:$PORT app:app`. Point the service root to the folder containing `app.py`. Check the public page, mesh switching, chart filtering, and the JSON routes before submitting the URL.

## Routes

- `/` serves the café and locally bundled Three.js and D3 assets.
- `/api/meshes` returns the manifest, measurements, and min/max bounds.
- `/api/meshes/<model_id>` returns one real indexed triangle mesh.
- `/api/furniture` returns cleaned listings and cleaning counts.
- `/api/modelnet` returns cleaned train/test counts for all 40 ModelNet40 classes.

Three.js centers and scales a display copy for the orbit camera. Measurements come from the original exported coordinates. D3 groups the filtered records by category to calculate medians and counts records in fixed price bands.

**Mascot:** The header pudding chef (`static/mascot.jpg`) is an original AI-generated illustration made for this project; it is not Sanrio artwork.

**Fonts:** Display and UI headings bundle **Cherry Bomb One** and **Fredoka** (both SIL Open Font License) locally in `static/vendor/fonts/` alongside their `OFL.txt` license files.

## Mesh source

[Instructor ModelNet40 folder](https://drive.google.com/drive/folders/1i8I1LW76CKk8ZkmxFJRdoC1e-qOMSxCi). The bundled JSON comes from 17 source OFF files downloaded in the notebook: 5 chairs (`chair_0884`, `chair_0885`, `chair_0886`, `chair_0866`, `chair_0869`), 2 tables (`table_0002`, `table_0004`), 2 stools (`stool_0001`, `stool_0002`), 2 benches (`bench_0005`, `bench_0010`), 1 sofa (`sofa_0003`), 1 bed (`bed_0001`), 1 wardrobe (`wardrobe_0002`), 1 bookshelf (`bookshelf_0006`), 1 TV stand (`tv_stand_0001`), and 1 desk (`desk_0002`). Original filenames, individual links, byte counts, and SHA-256 checksums are in `data/mesh_manifest.json`. Spans use source model-coordinate units and areas use squared model-coordinate units.

Category links are author-chosen by topic and do not represent product matches:

| ModelNet40 class | Related IKEA category |
|---|---|
| `chair` | Chairs |
| `table`, `desk` | Tables & desks |
| `stool` | Bar furniture |
| `bench` | Outdoor furniture |
| `sofa` | Sofas & armchairs |
| `bed` | Beds |
| `wardrobe` | Wardrobes |
| `bookshelf` | Bookcases & shelving units |
| `tv_stand` | TV & media furniture |

## ModelNet40 metadata

- [metadata_modelnet40.csv](https://drive.google.com/file/d/1BRHZnENn84oWHilxoWN5BvqOFbSDTKCn/view) from the instructor ModelNet40 folder, downloaded November 30, 2026. The CSV contains 12,311 records across 40 object classes with columns `object_id`, `class`, `split`, and `object_path`.
- In 1,308 rows across five two-word classes (`flower_pot`, `glass_box`, `night_stand`, `range_hood`, `tv_stand`), both `class` and the folder prefix in `object_path` truncate the name at the underscore (for example, `night`). Full class names were restored from `object_id` by stripping the trailing model index. Exact counts, source hash, and cleaning details are in `data/modelnet_classes.json`.

## Furniture data

- [Ahmed K. Allam, IKEA Furniture on Kaggle](https://www.kaggle.com/datasets/ahmedkallam/ikea-sa-furniture-web-scraping), catalog dated April 20, 2020. Kaggle records version 2 and lists the license as “Other (specified in description).” The description links the original IKEA catalog and supplies no further license terms.
- [TidyTuesday mirror and data dictionary](https://github.com/rfordatascience/tidytuesday/tree/main/data/2020/2020-11-03), CSV accessed November 30, 2026. The downloaded Kaggle v2 CSV and the mirror have identical SHA-256 hashes. The file contains 3,694 records. Kaggle's description lists 2,962 rows, so this analysis uses the count measured from the file. The exact input hash and column list are in `data/furniture.json`.
- Input columns include an unnamed index, item_id, name, category, price, old_price, sellable_online, link, other_colors, short_description, designer, depth, height, and width. The app retains item_id, name, category, and price. Prices are SAR. Unused size fields are centimeters.
- Retained ten categories: Chairs, Bar furniture, Café furniture, Outdoor furniture, Tables & desks, Sofas & armchairs, Beds, Wardrobes, Bookcases & shelving units, and TV & media furniture. Trimmed strings, parsed price as a number, and screened for missing IDs, nonpositive or nonfinite prices, and repeated category plus item ID. The ten categories supplied 2,992 rows and all 2,992 passed. Category totals count catalog listings within each category.

Reproduce the cleaning with:

```sh
curl -fsSL https://raw.githubusercontent.com/rfordatascience/tidytuesday/main/data/2020/2020-11-03/ikea.csv -o ikea.csv
python prepare_data.py ikea.csv
```

## Findings

1. Chair 0866 has 2,864 imported triangles versus 688 in Chair 0884, roughly 4.16 times as many, and 288 in Table 0004 (about 9.94 times as many). Chair 0866's Z span is about 30.84 model units versus 41.00 in Chair 0884, while Bench 0010 spans 534.12 × 1599.15 × 942.84 model units—showing that ModelNet40 files are not scaled to real-world dimensions.
2. Among the ten displayed categories, TV & media furniture has the lowest unfiltered median at 175.00 SAR across 190 listings. Wardrobes has the highest at 1,870.00 SAR across 236 listings.
3. With a maximum of 500 SAR, 251 of 481 Chair listings qualify, or 52.2%. In Café furniture, 17 of 26 qualify, or 65.4%. The percentages describe this catalog snapshot.
4. Across all 12,311 models in `metadata_modelnet40.csv`, `chair` is the largest class overall with 989 models (889 train, 100 test, or 8.0%). Among the 12 furniture classes, `wardrobe` (107 models) and `stool` (110 models: 90 train, 20 test) are the smallest, compared with 492 models for `table` and 193 for `bench`.

## AI collaboration note

ChatGPT helped organize the project. Antigravity helped put it through GitHub for deployment. It also added the extra ModelNet40 table, stool, and bench meshes and the ModelNet40 metadata chart. Antigravity also expanded the app to ten IKEA categories and 17 meshes.

One AI suggestion was to restore truncated two-word ModelNet40 class names (for example, `night` → `night_stand`) from `object_id`, because both the `class` column and the `object_path` folder were cut at the underscore. This was verified by checking that the cleaned data has exactly 40 classes totaling 12,311 models, and that 1,308 rows across `flower_pot`, `glass_box`, `night_stand`, `range_hood`, and `tv_stand` were restored. The fix was kept.

## Sanrio fan corner

`/api/sanrio` serves 69 rank records. The [Kaggle source](https://www.kaggle.com/datasets/alyahh/sanrio-character-rankings-top-10-19862024), marked MIT on Kaggle and downloaded November 30, 2026, contains 390 top-ten entries for 1986–2024. From those entries the app keeps Year, Rank, and Character Name for Hello Kitty (39) and Pompompurin (26). Four rows extend the series using Sanrio's official [2025](https://www.sanrio.co.jp/special/characterranking/2025/en/result/) and [2026](https://www.sanrio.co.jp/special/characterranking/2026/en/result/) overall results. The chart shows ordinal rank, with breaks wherever a character is absent from the top ten. This section supplements the café furniture analysis.
