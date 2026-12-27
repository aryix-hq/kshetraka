#!/usr/bin/env node
/**
 * Targeted Wikimedia Commons media completion pass for heritage/GI/temple/battle plugins.
 * Only attaches verified CC0 / Public Domain / CC-BY / CC-BY-SA raster images.
 */
import fs from "node:fs";
import path from "node:path";

const UA = "KshetrakaAtlasBot/1.0 (https://www.kshetraka.in; open-data)";
const FORBIDDEN_EXT = [".svg", ".svgz", ".tif", ".tiff", ".pdf", ".webm", ".ogv", ".gif", ".djvu"];
const PLUGINS = ["unesco-heritage", "temples-and-shrines", "gi-tags", "historic-battles"];

function mapLicense(shortName) {
  const s = (shortName || "").toLowerCase();
  if (s.includes("cc0") || s.includes("public domain") || s.includes("zero/1.0") || s === "pd" || s.startsWith("pd-")) {
    return {
      licenseCode: "CC0-1.0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      shareAlikeRequired: false
    };
  }
  if (s.includes("cc-by-sa") || s.includes("cc by-sa") || s.includes("by-sa")) {
    return {
      licenseCode: "CC-BY-SA-4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      shareAlikeRequired: true
    };
  }
  if (s.includes("cc-by") || s.includes("cc by") || s.includes("licenses/by/")) {
    return {
      licenseCode: "CC-BY-4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      shareAlikeRequired: false
    };
  }
  return null;
}

const SLUG_OVERRIDES = {
  "unesco-heritage": {
    "IN-04-055": "Capitol_Complex,_Chandigarh",
    "IN-07-091": "Red_Fort",
    "IN-07-094": "Humayun%27s_Tomb",
    "IN-08-108": "Ranthambore_Fort",
    "IN-10-229": "Nalanda_mahavihara",
    "IN-10-236": "Mahabodhi_Temple",
    "IN-23-446": "Sanchi",
    "IN-24-470": "Rani_ki_vav",
    "IN-29-576": "Western_Ghats",
    "IN-33-616": "Gangaikonda_Cholapuram"
  },
  "temples-and-shrines": {
    "IN-01-011": "Kheer_Bhawani",
    "IN-02-023": "Chaurasi_Temple,_Bharmour",
    "IN-02-029": "Chintpurni",
    "IN-07-094": "Laxminarayan_Temple,_Delhi",
    "IN-08-118": "Ranakpur_Jain_temple",
    "IN-09-197": "Kashi_Vishwanath_Temple",
    "IN-10-230": "Mahavir_Mandir",
    "IN-18-306": "Mahabhairav_Temple",
    "IN-19-334": "Tarapith",
    "IN-20-350": "Baidyanath_Temple",
    "IN-20-362": "Basukinath_Temple",
    "IN-22-404": "Korba,_Chhattisgarh",
    "IN-22-410": "Lakshman_Temple,_Sirpur",
    "IN-23-422": "Pitambara_Peeth",
    "IN-23-433": "Pashupatinath_Temple,_Mandsaur",
    "IN-23-435": "Mahakaleshwar_Jyotirlinga",
    "IN-24-484": "Kalika_Mata_Temple,_Pavagadh",
    "IN-27-520": "Ballaleshwar_Pali",
    "IN-27-521": "Bhimashankar_Temple",
    "IN-27-530": "Mahalakshmi_Temple,_Kolhapur",
    "IN-28-546": "Dwaraka_Tirumala",
    "IN-29-569": "Udupi_Sri_Krishna_Matha",
    "IN-29-570": "Sringeri_Sharada_Peetham",
    "IN-29-578": "Male_Mahadeshwara_Hills",
    "IN-30-585": "Mangueshi_Temple",
    "IN-32-594": "Guruvayur_Temple",
    "IN-33-614": "Ranganathaswamy_Temple,_Srirangam",
    "IN-33-616": "Gangaikonda_Cholapuram",
    "IN-33-617": "Nataraja_Temple,_Chidambaram",
    "IN-33-620": "Brihadisvara_Temple,_Thanjavur",
    "IN-33-623": "Meenakshi_Temple",
    "IN-33-627": "Thiruchendur_Murugan_Temple"
  },
  "gi-tags": {
    "IN-02-026": "Kullu_shawl",
    "IN-02-034": "Kinnauri_shawl",
    "IN-08-113": "Bandhani",
    "IN-08-130": "Koftgari",
    "IN-09-132": "Saharanpur",
    "IN-09-135": "Moradabad",
    "IN-09-142": "Khurja_pottery",
    "IN-09-143": "Aligarh",
    "IN-09-147": "Firozabad",
    "IN-10-229": "Khaja",
    "IN-12-245": "Tawang",
    "IN-14-277": "Chak-Hao",
    "IN-15-283": "Bird%27s_eye_chili",
    "IN-16-289": "Pineapple",
    "IN-17-298": "Mandarin_orange",
    "IN-19-327": "Darjeeling_tea",
    "IN-19-333": "Murshidabad",
    "IN-19-343": "Joynagarer_Moa",
    "IN-20-360": "Sohrai",
    "IN-21-370": "Sambalpuri_saree",
    "IN-22-414": "Dhokra",
    "IN-23-419": "Gajak",
    "IN-23-434": "Ratlami_Sev",
    "IN-23-440": "Maheshwar",
    "IN-23-453": "Gond_painting",
    "IN-27-526": "Solapur_chaddar",
    "IN-28-532": "Nirmal_toys",
    "IN-28-535": "Cheriyal_scroll_painting",
    "IN-28-536": "Hyderabadi_haleem",
    "IN-28-542": "Srikakulam",
    "IN-28-547": "Kondapalli_toys",
    "IN-28-554": "Kalamkari",
    "IN-29-577": "Mysore_rosewood_inlay",
    "IN-29-584": "Channapatna_toys",
    "IN-30-585": "Feni_(liquor)",
    "IN-32-599": "Aranmula_Kannadi",
    "IN-33-604": "Kanchipuram_silk_sari",
    "IN-33-610": "Erode_turmeric",
    "IN-33-612": "Panchamrita",
    "IN-33-615": "Perambalur",
    "IN-33-625": "Palkova",
    "IN-33-627": "Kadalai_mittai"
  },
  "historic-battles": {
    "IN-01-002": "Battle_of_Badgam",
    "IN-01-003": "Battle_of_Rezang_La",
    "IN-01-004": "Operation_Bison",
    "IN-01-022": "Battle_of_Basantar",
    "IN-03-037": "Battle_of_Kartarpur",
    "IN-03-051": "Battle_of_Chamkaur",
    "IN-06-075": "First_Battle_of_Panipat",
    "IN-07-090": "Narela",
    "IN-08-114": "Battle_of_Longewala",
    "IN-08-118": "Battle_of_Sammel",
    "IN-09-146": "Battle_of_Samugarh",
    "IN-09-147": "Battle_of_Chandawar",
    "IN-09-157": "Battle_of_Chinhat",
    "IN-10-219": "Battle_of_Ghaghra",
    "IN-10-232": "Battle_of_Chausa",
    "IN-18-305": "Ahom_kingdom",
    "IN-23-435": "Battle_of_Dharmat",
    "IN-23-442": "Battle_of_Sarangpur",
    "IN-23-444": "Battle_of_Bhopal",
    "IN-23-459": "Battle_of_Chanderi",
    "IN-27-500": "Battle_of_Shakar_Kheda",
    "IN-27-505": "Battle_of_Sitabuldi",
    "IN-27-515": "Battle_of_Palkhed",
    "IN-27-521": "Battle_of_Poona",
    "IN-27-522": "Battle_of_Kharda",
    "IN-27-524": "Battle_of_Udgir",
    "IN-27-530": "Battle_of_Pavan_Khind",
    "IN-28-543": "Battle_of_Bobbili",
    "IN-29-556": "Badami",
    "IN-29-564": "Haveri_district",
    "IN-29-572": "Siege_of_Bangalore",
    "IN-33-604": "Battle_of_Pullalur",
    "IN-33-619": "Battle_of_Venni",
    "IN-33-628": "Pandya_dynasty"
  }
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchJson(url) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function resolveCommonsMeta(fileName) {
  const cleanName = decodeURIComponent(fileName).replace(/^File:/i, "");
  if (FORBIDDEN_EXT.some((e) => cleanName.toLowerCase().endsWith(e))) return null;
  const cm = await fetchJson(
    `https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata|url&iiurlwidth=800&titles=File:${encodeURIComponent(cleanName)}&format=json`
  );
  const page = Object.values(cm?.query?.pages || {})[0];
  const info = page?.imageinfo?.[0];
  const meta = info?.extmetadata;
  if (!meta) return null;
  const lic = mapLicense(meta.LicenseShortName?.value || meta.License?.value || "");
  if (!lic) return null;
  const thumbUrl = info.thumburl || info.url;
  if (!thumbUrl || FORBIDDEN_EXT.some((e) => thumbUrl.toLowerCase().split("?")[0].endsWith(e))) return null;
  const rawArtist = (meta.Artist?.value || "Wikimedia Commons Contributor").replace(/<[^>]+>/g, "").trim();
  const creator = rawArtist.slice(0, 100) || "Wikimedia Commons Contributor";
  return {
    url: thumbUrl,
    sourceUrl: info.descriptionurl || `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(cleanName)}`,
    creator,
    license: { ...lic, attribution: `${creator} via Wikimedia Commons` }
  };
}

async function tryWikipediaTitle(title, prefix) {
  const sum = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`);
  const imgUrl = sum?.originalimage?.source || sum?.thumbnail?.source;
  if (!imgUrl) return null;
  const parts = imgUrl.split("/");
  const fileName = imgUrl.includes("/thumb/") ? parts[parts.length - 2] : parts[parts.length - 1];
  const resolved = await resolveCommonsMeta(fileName);
  if (!resolved) return null;
  return {
    mediaId: `${prefix}-${decodeURIComponent(title).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48)}`,
    url: resolved.url,
    sourceUrl: resolved.sourceUrl,
    creator: resolved.creator,
    caption: (sum.title || decodeURIComponent(title).replace(/_/g, " ")).trim(),
    license: resolved.license
  };
}

async function tryCommonsSearch(query, prefix) {
  const data = await fetchJson(
    `https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=5&srsearch=${encodeURIComponent(query)}&format=json`
  );
  for (const hit of data?.query?.search || []) {
    const resolved = await resolveCommonsMeta(hit.title);
    if (resolved) {
      return {
        mediaId: `${prefix}-${query.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48)}`,
        url: resolved.url,
        sourceUrl: resolved.sourceUrl,
        creator: resolved.creator,
        caption: query.slice(0, 120),
        license: resolved.license
      };
    }
  }
  return null;
}

async function main() {
  let grandTotal = 0;
  for (const pluginId of PLUGINS) {
    const dataPath = path.join(process.cwd(), "src/plugins/themes", pluginId, "data.json");
    const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
    const overrides = SLUG_OVERRIDES[pluginId] || {};
    let added = 0;
    let remaining = 0;
    for (const [rid, rec] of Object.entries(data.records || {})) {
      if (rec.media && rec.media.length > 0) continue;
      const rawTitle = String(rec.summary || "").split(":")[0].split("(")[0].trim();
      const slug = overrides[rid];
      let asset = null;
      if (slug) {
        asset = await tryWikipediaTitle(slug, pluginId);
      }
      if (!asset && rawTitle) {
        asset = await tryCommonsSearch(`${rawTitle} India`, pluginId);
      }
      if (asset) {
        rec.media = [asset];
        added++;
        grandTotal++;
        console.log(`+ [${pluginId}] ${rid} -> ${asset.caption} (${asset.license.licenseCode})`);
      } else {
        remaining++;
        console.log(`- [${pluginId}] ${rid} (${rawTitle}): no verified CC image found`);
      }
      await sleep(120);
    }
    if (added > 0) {
      fs.writeFileSync(dataPath, JSON.stringify(data, null, 2) + "\n", "utf8");
    }
    console.log(`=== ${pluginId}: +${added} added, ${remaining} still missing ===`);
  }
  console.log(`TOTAL ADDED: ${grandTotal}`);
}

main();
