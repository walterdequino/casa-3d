# Texture and HDRI credits

Every file in this folder comes from a CC0 1.0 (public domain) source, except the `marble` and `fabric` sets, which are
own procedural textures drawn by `tools/texturas.py`. The originals were downloaded at 2K and
re-encoded for the viewer as `<set>_<map>_<2k|1k>` (`bark`, `fabric`, `linen` and `metal` only in 1K): `d` albedo (WebP), `n` OpenGL normal (WebP), `r` roughness (JPEG).
The albedos were colour-calibrated (per-channel gain in linear light, the floor converted to neutral grey) so the
materials keep the colours they were tuned with.

## PBR sets (`pbr/`)

| Set | Used for | Source asset | Author(s) | Licence |
|---|---|---|---|---|
| `stone` | Stone walls, plinths, columns | [Stone Wall](https://polyhaven.com/a/stone_wall), Poly Haven | Charlotte Baglioni (photography), Dario Barresi (processing) | CC0 1.0 |
| `stucco` | Exterior render (HD walls) | [Plastered Wall](https://polyhaven.com/a/plastered_wall), Poly Haven | Amal Kumar | CC0 1.0 |
| `deck` | Deck boards | [Wood Floor Deck](https://polyhaven.com/a/wood_floor_deck), Poly Haven | Dimitrios Savva | CC0 1.0 |
| `concrete` | Copings, slab edges, steps | [Granular Concrete](https://polyhaven.com/a/granular_concrete), Poly Haven | Michael Jenkins (photography), Dario Barresi (processing) | CC0 1.0 |
| `floor` | Interior porcelain floor (albedo only: one slab cropped into the 60 × 120 tile) | [Marble 01](https://polyhaven.com/a/marble_01), Poly Haven | Rob Tuytel | CC0 1.0 |
| `roof` | Sheet-metal roof | [Box Profile Metal Sheet](https://polyhaven.com/a/box_profile_metal_sheet), Poly Haven | Amal Kumar | CC0 1.0 |
| `bark` | Tree trunks | [Tree Bark 03](https://polyhaven.com/a/tree_bark_03), Poly Haven | Rob Tuytel | CC0 1.0 |
| `cobble` | Driveway cobblestones | [Cobblestone Pavement](https://polyhaven.com/a/cobblestone_pavement), Poly Haven | Charlotte Baglioni | CC0 1.0 |
| `paver` | Street pavers: the face of each piece (the laying is drawn by the viewer; 1K colour only on phones) | [Concrete Pavers](https://polyhaven.com/a/concrete_pavers), Poly Haven | Amal Kumar | CC0 1.0 |
| `timber` | Pergola and bed timber | [Wood 060](https://ambientcg.com/view?id=Wood060), ambientCG | ambientCG | CC0 1.0 |
| `walnut` | Walnut joinery and doors | [Walnut Veneer](https://polyhaven.com/a/walnut_veneer), Poly Haven | Jenelle van Heerden | CC0 1.0 |
| `ash` | Kitchen fronts, light-wood option (albedo only) | [Ash Veneer](https://polyhaven.com/a/ash_veneer), Poly Haven | Jenelle van Heerden | CC0 1.0 |
| `linen` | Curtains, bedding and other plain cloths | [Rough Linen](https://polyhaven.com/a/rough_linen), Poly Haven | colormass (photography), Rico Cilliers (processing) | CC0 1.0 |
| `carpet` | Rugs | [Carpet 016](https://ambientcg.com/view?id=Carpet016), ambientCG | ambientCG | CC0 1.0 |
| `travertine` | Worktop and TV wall option (albedo only) | [Travertine 009](https://ambientcg.com/view?id=Travertine009), ambientCG | ambientCG | CC0 1.0 |
| `marble` | Calacatta-style marble | Own procedural texture (`tools/texturas.py`) | — | — |
| `fabric` | Boucle upholstery and towels | Own procedural texture (`tools/texturas.py`) | — | — |
| `metal` | Brushed-metal relief on bare metals | [Metal 009](https://ambientcg.com/view?id=Metal009), ambientCG | ambientCG | CC0 1.0 |

## Sky and vegetation (`nature/`)

Cut-outs, crops and recompositions of the originals. `leaves` is a 2 × 2 atlas of leaf sprays and `tufts` a 4 × 2 atlas of grass.

| File | Used for | Source asset | Author(s) | Licence |
|---|---|---|---|---|
| `sky_day_*.webp` | Daytime sky (upper hemisphere) | [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), Poly Haven | Greg Zaal (original), Jarod Guest (sky edits) | CC0 1.0 |
| `sky_gold_*.webp` | Golden-hour sky (upper hemisphere) | [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky), Poly Haven | Greg Zaal (original), Jarod Guest (sky edits) | CC0 1.0 |
| `leaves_*.webp` | Trees, shrubs and potted plants | [Island Tree 01](https://polyhaven.com/a/island_tree_01), [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree), [Shrub 02](https://polyhaven.com/a/shrub_02), [Shrub 03](https://polyhaven.com/a/shrub_03), Poly Haven | Rob Tuytel, Rico Cilliers | CC0 1.0 |
| `tufts.webp` | Lawn and dry grass | [Grass Medium 01](https://polyhaven.com/a/grass_medium_01), Poly Haven | Rob Tuytel (photography), Rico Cilliers (modelling) | CC0 1.0 |
| `lawn.webp` | Lawn ground | [Leafy Grass](https://polyhaven.com/a/leafy_grass), Poly Haven | Charlotte Baglioni | CC0 1.0 |
| `hill.webp` | Dry ground and hills | [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock), Poly Haven | Rob Tuytel | CC0 1.0 |

## HDRI skies (`hdri/`, 1K Radiance HDR, unmodified)

| File | Used for | Source asset | Author(s) | Licence |
|---|---|---|---|---|
| `kloofendal_48d_partly_cloudy_puresky_1k.hdr` | Daylight image-based lighting | [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), Poly Haven | Greg Zaal (original), Jarod Guest (sky edits) | CC0 1.0 |
| `kloppenheim_06_puresky_1k.hdr` | Golden-hour image-based lighting | [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky), Poly Haven | Greg Zaal, Jarod Guest | CC0 1.0 |
