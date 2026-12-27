# Upstream Attribution & Base-Layer Licenses — Kshetraka Atlas

While Kshetraka Atlas's curated JSON datasets are published under [`CC BY 4.0`](./LICENSE-DATA-CC-BY.txt) and application code/schemas/docs under [`CC0 1.0 Universal`](./LICENSE-CODE-CC0.txt), specific upstream base layers retain their original licenses and attribution requirements. See also [`LICENSES.md`](./LICENSES.md).

| Layer / Artifact | Upstream Source | Original License / Terms | Required Attribution |
| :--- | :--- | :--- | :--- |
| **India District Boundaries (`641`, Census 2011)** | [DataMeet India Maps](https://github.com/datameet/maps) | `CC BY 2.5 IN` | DataMeet Community (Census 2011 district polygons) |
| **Parliamentary & Assembly Constituencies (`PC`/`AC`)** | [DataMeet Maps](https://projects.datameet.org/maps/) | `CC BY 2.5 IN` | DataMeet Community (`india-pc-2008`, `32` `ac/*.topo.json`) |
| **Neighboring Subcontinent Context (`EXT-*`)** | [Natural Earth](https://www.naturalearthdata.com/) | Public Domain | Natural Earth (archival pre-1947 context only) |
| **International Boundary Reference** | [Survey of India](https://surveyofindia.gov.in/) | Government of India reference | Survey of India, Dept. of Science & Technology |
| **Historical Election Results** | [ECI](https://www.eci.gov.in/) & TCPD LokDhaba | Public archival / academic open data | Election Commission of India / Trivedi Centre for Political Data |
| **GI-Tagged Products** | [IP India GI Registry](https://search.ipindia.gov.in/GIRPublicSearch/), [DC Handlooms](https://handlooms.gov.in/), [ISRO Bhuvan GI](https://bhuvan-app1.nrsc.gov.in/geographicalindication/) | Government of India public registries | Controller General of Patents, Designs & Trade Marks / Ministry of Textiles / ISRO NRSC |
| **UNESCO World Heritage Sites (45)** | [UNESCO WHC — India](https://whc.unesco.org/en/statesparties/in/), [ASI](https://www.asi.nic.in/pages/World-Heritage/HQ), [PIB](https://pib.gov.in/) | Public factual listings | UNESCO World Heritage Centre / Archaeological Survey of India / PIB |
| **Earth Sciences & Ecology** | [GSI](https://gsi.gov.in/home/), [ICAR NBSS&LUP](https://www.nbsslup.in/), [MoEFCC / WII](https://wiienvis.nic.in/), [FSI](https://fsi.nic.in/), [MoES](https://www.moes.gov.in/) | Government of India open scientific data | Respective agencies cited per record in `sources[]` |
| **Third-Party Photographs (`253` images)** | Wikimedia Commons | Per-asset `CC0 1.0`, `CC BY`, or `CC BY-SA` (`CC BY-NC` excluded) | Individual `creator`, `sourceUrl`, and `licenseCode` stored per record and in `public/data/media-manifest.json` |
| **Narration Audio (`2,528` `.m4a` clips)** | Local [Kokoro-82M](https://github.com/hexgrad/kokoro) TTS | Apache-2.0 model; scripts `CC BY 4.0` | Kshetraka Atlas (ARYIX) |

## Geometry Epoch Disclosure
- Core choropleth datasets use the **Census 2011 `641`-district geometry epoch** (`census-2011-641`) for statistical and historical continuity.
- Newly formed or renamed modern districts (e.g., *Yadadri Bhuvanagiri*, *Mulugu*, *Jangaon*, *Vijayanagara*, *Bengaluru South*, *NTR*, *Anakapalli*, *Konaseema*, *Tirupati*, *Charaideo*, *Kallakurichi*) are mapped cleanly onto their parent Census 2011 polygons via [`public/data/district-crosswalk.json`](./public/data/district-crosswalk.json).
