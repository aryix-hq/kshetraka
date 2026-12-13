#!/usr/bin/env node
import fs from "node:fs";

const DATA_PATH = "src/plugins/themes/food/data.json";
const FORBIDDEN_EXT = [".svg", ".svgz", ".html", ".htm", ".js", ".mjs", ".xml"];

const REGION_WIKI_SLUGS = {
  "IN-29-577": "Mysore_pak",
  "IN-28-536": "Hyderabadi_biryani",
  "IN-28-554": "Tirupati_laddu",
  "IN-29-569": "Udupi_cuisine",
  "IN-29-575": "Neer_dosa",
  "IN-33-620": "Pongal_(dish)",
  "IN-33-623": "Jigarthanda",
  "IN-32-595": "Appam",
  "IN-30-585": "Bebinca",
  "IN-27-521": "Modak",
  "IN-27-519": "Vada_pav",
  "IN-24-474": "Dhokla",
  "IN-08-113": "Dal_baati",
  "IN-08-110": "Ghevar",
  "IN-08-101": "Bikaneri_bhujia",
  "IN-19-342": "Rasgulla",
  "IN-21-387": "Chhena_poda",
  "IN-21-381": "Dahibara_Aloodum",
  "IN-10-230": "Litti_(cuisine)",
  "IN-10-215": "Makhana",
  "IN-09-157": "Tunde_ke_kabab",
  "IN-09-146": "Petha",
  "IN-09-197": "Paan",
  "IN-03-049": "Amritsari_kulcha",
  "IN-01-010": "Rogan_josh",
  "IN-01-003": "Thukpa",
  "IN-11-244": "Momos",
  "IN-18-322": "Assamese_cuisine",
  "IN-14-277": "Manipuri_cuisine",
  "IN-29-562": "Dharwad_pedha",
  "IN-09-188": "Kalanamak_rice",
  "IN-19-335": "Sitabhog",
  "IN-23-434": "Ratlami_Sev",
  "IN-32-593": "Matta_rice",
  "IN-09-133": "Jaggery"
};

function mapLicense(shortName) {
  const s = (shortName || "").toLowerCase();
  if (s.includes("cc0") || s.includes("public domain")) {
    return {
      licenseCode: "CC0-1.0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      attribution: "Wikimedia Commons (Public Domain / CC0)",
      shareAlikeRequired: false
    };
  }
  if (s.includes("cc-by-sa") || s.includes("cc by-sa")) {
    return {
      licenseCode: "CC-BY-SA-4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      attribution: "Wikimedia Commons Contributors",
      shareAlikeRequired: true
    };
  }
  if (s.includes("cc-by") || s.includes("cc by")) {
    return {
      licenseCode: "CC-BY-4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      attribution: "Wikimedia Commons Contributors",
      shareAlikeRequired: false
    };
  }
  return null;
}

async function fetchVerifiedMedia(slug) {
  const sumRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, {
    headers: { "User-Agent": "KshetrakaAtlasBot/1.0 (https://www.kshetraka.in)" }
  });
  if (!sumRes.ok) return null;
  const sum = await sumRes.json();
  const imgUrl = sum.thumbnail?.source || sum.originalimage?.source;
  if (!imgUrl) return null;
  const lower = imgUrl.toLowerCase();
  if (FORBIDDEN_EXT.some((e) => lower.endsWith(e))) return null;

  // Derive File: title from thumbnail/original URL
  const parts = imgUrl.split("/");
  let fileName = parts[parts.length - 1];
  if (imgUrl.includes("/thumb/")) {
    fileName = parts[parts.length - 2];
  }
  fileName = decodeURIComponent(fileName);

  const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata|url&titles=File:${encodeURIComponent(fileName)}&format=json`;
  const cmRes = await fetch(apiUrl, {
    headers: { "User-Agent": "KshetrakaAtlasBot/1.0 (https://www.kshetraka.in)" }
  });
  if (!cmRes.ok) return null;
  const cm = await cmRes.json();
  const pages = cm.query?.pages || {};
  const page = Object.values(pages)[0];
  const info = page?.imageinfo?.[0];
  const meta = info?.extmetadata;
  if (!meta) return null;

  const lic = mapLicense(meta.LicenseShortName?.value || meta.License?.value || "");
  if (!lic) return null;

  const rawArtist = (meta.Artist?.value || "Wikimedia Commons Contributor").replace(/<[^>]+>/g, "").trim();
  const creator = rawArtist.slice(0, 100) || "Wikimedia Commons Contributor";
  const caption = (sum.title || slug.replace(/_/g, " ")).trim();
  const sourceUrl = info.descriptionurl || `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fileName)}`;

  return {
    mediaId: `food-${slug.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    url: imgUrl,
    sourceUrl,
    creator,
    caption,
    license: {
      ...lic,
      attribution: `${creator} via Wikimedia Commons`
    }
  };
}

async function main() {
  const data = JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
  let attached = 0;

  for (const [rid, slug] of Object.entries(REGION_WIKI_SLUGS)) {
    if (!data.records[rid]) continue;
    try {
      const asset = await fetchVerifiedMedia(slug);
      if (asset) {
        data.records[rid].media = [asset];
        attached += 1;
        console.log(`+ ${rid} (${slug}): ${asset.license.licenseCode}`);
      } else {
        console.log(`- ${rid} (${slug}): skipped (no compatible CC image)`);
      }
    } catch (err) {
      console.warn(`! ${rid} (${slug}): ${err.message}`);
    }
  }

  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2) + "\n");
  console.log(`Attached verified Wikimedia CC media to ${attached} food records.`);
}

main();
