export interface TourStop {
  regionId: string;
  title: string;
  story: string;
  narrationText: string;
}

export interface DomainStory {
  domain: string;
  thesis: string;
  calloutStat: string;
  calloutLabel: string;
  tourStops: TourStop[];
}

export interface YearChronicle {
  year: number;
  headline: string;
  summary: string;
  keyChanges: string[];
  focusRegionId?: string;
  narrationText: string;
}

export const DOMAIN_STORIES: Record<string, DomainStory> = {
  "climate-and-monsoon": {
    domain: "climate-and-monsoon",
    thesis:
      "Driven by the annual migration of the ITCZ, Coriolis deflection, and India's mountain relief, the monsoon divides the subcontinent into rainforests, rain shadows, winter-rain plains, and cyclone coasts.",
    calloutStat: "20",
    calloutLabel: "Climate Zones Mapped",
    tourStops: [
      {
        regionId: "IN-17-298",
        title: "Mawsynram & Cherrapunji",
        story: "World's wettest escarpment belt receiving over 11,000 mm of annual orographic monsoon rainfall.",
        narrationText: "Mawsynram in the East Khasi Hills receives over 11,000 millimetres of annual monsoon rainfall."
      },
      {
        regionId: "IN-32-595",
        title: "Kochi — Monsoon Onset",
        story: "Gateway where the Arabian Sea branch of the Southwest Monsoon reaches India around June 1.",
        narrationText: "Kochi on the Malabar coast welcomes the onset of the Southwest Monsoon around June first."
      },
      {
        regionId: "IN-01-003",
        title: "Leh — Cold Rain Shadow",
        story: "High-altitude cold desert shielded from monsoon clouds by the Great Himalayas.",
        narrationText: "Leh lies in the Himalayan rain shadow, creating a high-altitude cold desert with under 100 millimetres of rain."
      }
    ]
  },
  "physiography-and-passes": {
    domain: "physiography-and-passes",
    thesis:
      "From the Karakoram and Eastern Himalayas to the ancient Aravallis, Vindhyas, Western Ghats, and Meghalaya Plateau, India's relief shapes its monsoons, rivers, and trade corridors.",
    calloutStat: "28",
    calloutLabel: "Peaks, Ranges & Passes",
    tourStops: [
      {
        regionId: "IN-11-242",
        title: "Kangchenjunga (8,586 m)",
        story: "India's highest peak anchoring the Eastern Himalaya on the Sikkim–Nepal frontier.",
        narrationText: "Kangchenjunga in West Sikkim rises to 8,586 metres as India's highest peak."
      },
      {
        regionId: "IN-32-596",
        title: "Anamudi (2,695 m)",
        story: "Highest summit of the Western Ghats and all of peninsular India.",
        narrationText: "Anamudi in Idukki district is the highest peak in peninsular India at 2,695 metres."
      },
      {
        regionId: "IN-11-244",
        title: "Nathu La Pass (4,310 m)",
        story: "Historic trans-Himalayan Silk Route gateway connecting Sikkim to Tibet.",
        narrationText: "Nathu La in East Sikkim connects the Eastern Himalayas to Tibet along a historic Silk Route."
      }
    ]
  },
  "dams-and-hydro": {
    domain: "dams-and-hydro",
    thesis: "Exact district locations of India's operational and under-construction dams, reservoirs, and hydroelectric power stations across Himalayan and peninsular river basins.",
    calloutStat: "18",
    calloutLabel: "Exact Districts Mapped",
    tourStops: [
      { regionId: "IN-05-059", title: "Tehri Dam (260.5 m)", story: "India's tallest rockfill dam on the Bhagirathi.", narrationText: "Tehri Dam in Uttarakhand is India's tallest rockfill dam." },
      { regionId: "IN-18-308", title: "Subansiri Lower HEP (UC)", story: "2,000 MW gravity dam in the Eastern Himalayas under construction.", narrationText: "Subansiri Lower is a 2,000 megawatt hydroelectric project under construction." }
    ]
  },
  "power-plants": {
    domain: "power-plants",
    thesis: "Exact district locations of India's nuclear reactors (operational & under construction), super thermal stations, and mega solar/wind renewable parks.",
    calloutStat: "18",
    calloutLabel: "Exact Districts Mapped",
    tourStops: [
      { regionId: "IN-33-628", title: "Kudankulam NPP", story: "India's largest nuclear power site with four units under construction.", narrationText: "Kudankulam in Tirunelveli is India's largest nuclear power site." },
      { regionId: "IN-08-113", title: "Bhadla Solar Park", story: "One of the world's largest solar parks spanning 2,245 MW in Jodhpur.", narrationText: "Bhadla Solar Park in Jodhpur is one of the largest solar complexes in the world." }
    ]
  },
  "major-mines": {
    domain: "major-mines",
    thesis: "Exact district locations of India's flagship coal, iron ore, gold, copper, diamond, uranium, bauxite, lignite, zinc–lead, and petroleum extraction sites.",
    calloutStat: "18",
    calloutLabel: "Exact Districts Mapped",
    tourStops: [
      { regionId: "IN-20-354", title: "Jharia Coalfield", story: "India's premier prime coking coal belt in Dhanbad.", narrationText: "Jharia Coalfield in Dhanbad supplies prime coking coal to steel plants." },
      { regionId: "IN-23-426", title: "Panna Diamond Mine", story: "India's sole mechanized diamond mine in a kimberlite pipe.", narrationText: "Majhgawan in Panna is India's sole mechanized diamond mine." }
    ]
  },
  "major-factories": {
    domain: "major-factories",
    thesis: "Exact district locations of India's steel plants, refineries, aerospace hubs, rail factories, auto/EV clusters, petrochemicals, and semiconductor fabs.",
    calloutStat: "18",
    calloutLabel: "Exact Districts Mapped",
    tourStops: [
      { regionId: "IN-20-357", title: "Tata Steel Jamshedpur", story: "India's first integrated private steel plant founded in 1907.", narrationText: "Tata Steel Jamshedpur is India's first integrated private steel plant." },
      { regionId: "IN-24-474", title: "Dholera Semiconductor Fab (UC)", story: "India's first commercial wafer fab under construction.", narrationText: "Dholera hosts India's first commercial semiconductor fab under construction." }
    ]
  },
  "historic-battles": {
    domain: "historic-battles",
    thesis: "From Kalinga and Tarain to Panipat, Plassey, the 1857 Rebellion, Kohima, and Kargil — decisive battles and wars mapped to their exact modern districts.",
    calloutStat: "22",
    calloutLabel: "Battlefields Mapped",
    tourStops: [
      { regionId: "IN-06-075", title: "Three Battles of Panipat", story: "1526, 1556, and 1761 — three clashes that repeatedly reshaped North Indian rule.", narrationText: "Panipat hosted three decisive battles in 1526, 1556, and 1761." },
      { regionId: "IN-19-336", title: "Battle of Plassey (1757)", story: "Inaugurated East India Company political rule in Bengal.", narrationText: "The Battle of Plassey in 1757 inaugurated East India Company rule in Bengal." },
      { regionId: "IN-01-004", title: "Kargil War (1999)", story: "High-altitude conflict along the Dras–Kargil ridgelines.", narrationText: "Kargil and Dras witnessed the high-altitude 1999 conflict." }
    ]
  },
  "archaeological-sites": {
    domain: "archaeological-sites",
    thesis:
      "From Harappan brick cities and Mauryan pillars to medieval temple capitals and freedom-movement landmarks, India's built memory traces five millennia across modern districts.",
    calloutStat: "35",
    calloutLabel: "Site Districts Mapped",
    tourStops: [
      {
        regionId: "IN-24-468",
        title: "Dholavira, Rann of Kutch",
        story: "A major Harappan city renowned for precision stone masonry and sophisticated rainwater harvesting reservoirs.",
        narrationText: "Dholavira in the Rann of Kutch was a major Harappan city renowned for stone masonry and rainwater harvesting reservoirs."
      },
      {
        regionId: "IN-10-230",
        title: "Pataliputra (Patna)",
        story: "Imperial capital of Magadha, the Mauryas, and the Guptas at the confluence of the Ganga and Son.",
        narrationText: "Pataliputra served as the imperial capital of Magadha, the Mauryas, and the Guptas along the Ganga."
      },
      {
        regionId: "IN-29-565",
        title: "Hampi (Vijayanagara)",
        story: "Boulder-strewn capital of the Vijayanagara Empire along the Tungabhadra river.",
        narrationText: "Hampi was the monumental capital of the Vijayanagara Empire along the Tungabhadra river."
      }
    ]
  },
  "ports-and-trade-routes": {
    domain: "ports-and-trade-routes",
    thesis:
      "Monsoon winds linked India's western and eastern coasts to Mesopotamia, Rome, Arabia, and Southeast Asia—transforming port cities into hubs of spice, silk, and cultural exchange.",
    calloutStat: "16",
    calloutLabel: "Port Districts Mapped",
    tourStops: [
      {
        regionId: "IN-24-488",
        title: "Bharuch (Barygaza)",
        story: "Ancient estuarine gateway on the Narmada connecting inland trade routes to the Arabian Sea.",
        narrationText: "Bharuch, known in ancient maritime logs as Barygaza, linked central India to Arabian Sea trade."
      },
      {
        regionId: "IN-32-595",
        title: "Muziris & Kochi",
        story: "Historic Malabar Coast emporium famed for black pepper and maritime exchange across the Indian Ocean.",
        narrationText: "Muziris and Kochi anchored the Malabar Coast spice trade across the Indian Ocean."
      },
      {
        regionId: "IN-34-635",
        title: "Arikamedu (Puducherry)",
        story: "Coromandel archaeological port yielding Roman amphorae, beads, and Indo-Mediterranean trade evidence.",
        narrationText: "Arikamedu near Puducherry reveals Indo-Mediterranean trade links through Roman amphorae and glass beads."
      }
    ]
  },
  polities: {
    domain: "polities",
    thesis:
      "From 560+ princely states and British provinces in 1947 to 28 States and 8 Union Territories today, India's internal map was redrawn around language, culture, and governance.",
    calloutStat: "300 CE → 2026",
    calloutLabel: "17 Constitutional Milestones",
    tourStops: []
  },
  rivers: {
    domain: "rivers",
    thesis:
      "Two distinct hydrological engines feed India: perennial snow-fed Himalayan systems in the north and monsoon-driven peninsular rivers carving ancient Deccan plateaus.",
    calloutStat: "23",
    calloutLabel: "Major River Courses Mapped",
    tourStops: [
      {
        regionId: "IN-05-056",
        title: "Gaumukh & Yamunotri Headwaters",
        story: "High in Uttarkashi, glacial melt forms the Bhagirathi and Yamuna before descending into the Gangetic plain.",
        narrationText: "High in Uttarkashi, Himalayan glacial melt forms the Bhagirathi and Yamuna before descending into the Gangetic plain."
      },
      {
        regionId: "IN-18-321",
        title: "Brahmaputra Braided Valley",
        story: "Entering from Arunachal as the Siang, the Brahmaputra widens into one of the world's largest braided river valleys across Assam.",
        narrationText: "Entering from Arunachal as the Siang, the Brahmaputra widens into a vast braided river valley across Assam."
      },
      {
        regionId: "IN-27-516",
        title: "Godavari at Trimbakeshwar",
        story: "Rising in the Western Ghats near Nashik, the Godavari flows 1,465 kilometres eastward across the Deccan to the Bay of Bengal.",
        narrationText: "Rising in the Western Ghats near Nashik, the Godavari flows eastward across the Deccan to the Bay of Bengal."
      },
      {
        regionId: "IN-29-576",
        title: "Kaveri at Talakaveri",
        story: "Born in the misty Brahmagiri hills of Kodagu, the Kaveri sustains Karnataka's plateau and Tamil Nadu's fertile delta.",
        narrationText: "Born in the Brahmagiri hills of Kodagu, the Kaveri sustains Karnataka's plateau and Tamil Nadu's fertile delta."
      }
    ]
  },
  languages: {
    domain: "languages",
    thesis:
      "India's 22 Scheduled Languages and hundreds of regional tongues span four distinct language families, shaping state borders, scripts, and literary traditions.",
    calloutStat: "21",
    calloutLabel: "Primary Spoken Languages",
    tourStops: [
      {
        regionId: "IN-29-572",
        title: "Kannada & Coastal Multilingualism",
        story: "Karnataka anchors Kannada's classical literary heritage alongside Tulu, Kodava, and Konkani along the western coast.",
        narrationText: "Karnataka anchors Kannada's classical literary heritage alongside Tulu, Kodava, and Konkani along the western coast."
      },
      {
        regionId: "IN-33-603",
        title: "Tamil Classical Tradition",
        story: "Tamil Nadu preserves one of the world's longest-running classical literary traditions, continuously spoken for over two millennia.",
        narrationText: "Tamil Nadu preserves one of the world's longest-running classical literary traditions."
      },
      {
        regionId: "IN-14-277",
        title: "Meitei Mayek in Manipur",
        story: "Manipur's official classical language, Meitei, is written in its indigenous Meitei Mayek script.",
        narrationText: "Manipur's official classical language, Meitei, is written in its indigenous Meitei Mayek script."
      }
    ]
  },
  landmarks: {
    domain: "landmarks",
    thesis:
      "Rock-cut caves, stepwells, astronomical observatories, and temple complexes record millennia of regional engineering and artistic patronage.",
    calloutStat: "641",
    calloutLabel: "Districts Indexed",
    tourStops: [
      {
        regionId: "IN-29-572",
        title: "Bengaluru & Deccan Heritage",
        story: "From Kempegowda's 16th-century watchtowers to Lalbagh's botanical glasshouse, Bengaluru bridges Deccan history and modern science.",
        narrationText: "From sixteenth-century watchtowers to Lalbagh's botanical glasshouse, Bengaluru bridges Deccan history and modern science."
      },
      {
        regionId: "IN-08-110",
        title: "Amber Fort & Jantar Mantar, Jaipur",
        story: "Jaipur's Rajput-Mughal hill forts and Sawai Jai Singh's 18th-century stone astronomical instruments stand as UNESCO World Heritage marvels.",
        narrationText: "Jaipur's Rajput hill forts and eighteenth-century stone astronomical instruments at Jantar Mantar stand as UNESCO World Heritage marvels."
      },
      {
        regionId: "IN-27-515",
        title: "Ajanta & Ellora Rock-Cut Caves",
        story: "Carved into basalt cliffs near Aurangabad, Ajanta's murals and Ellora's monolithic Kailasa temple span Buddhist, Hindu, and Jain artistry.",
        narrationText: "Carved into basalt cliffs near Aurangabad, Ajanta and Ellora showcase centuries of monolithic rock-cut architecture."
      },
      {
        regionId: "IN-33-620",
        title: "Brihadeeswarar Temple, Thanjavur",
        story: "Completed in 1010 CE under Rajaraja Chola I, Thanjavur's granite vimana exemplifies Chola structural mastery.",
        narrationText: "Completed in 1010 CE under Rajaraja Chola, Thanjavur's Brihadeeswarar Temple exemplifies Chola granite architecture."
      }
    ]
  },
  "art-forms": {
    domain: "art-forms",
    thesis:
      "Regional performing arts, folk theatre, and textile crafts remain deeply rooted in local geography, temple patronage, and seasonal festivals.",
    calloutStat: "Evergreen",
    calloutLabel: "Living Cultural Traditions",
    tourStops: [
      {
        regionId: "IN-29-577",
        title: "Mysuru & Karnataka Folk Arts",
        story: "Yakshagana, Dollu Kunitha, and Mysore gold-leaf painting reflect centuries of coastal and courtly artistic synthesis.",
        narrationText: "Yakshagana, Dollu Kunitha, and Mysore painting reflect centuries of coastal and courtly artistic synthesis."
      },
      {
        regionId: "IN-32-594",
        title: "Kathakali & Thrissur Pooram",
        story: "Thrissur anchors Kerala's classical Kathakali dance-drama, Koodiyattam Sanskrit theatre, and percussive Chenda Melam ensembles.",
        narrationText: "Thrissur anchors Kerala's classical Kathakali dance-drama, Koodiyattam theatre, and percussive Chenda Melam ensembles."
      },
      {
        regionId: "IN-24-468",
        title: "Kutch Rogan Art & Embroidery",
        story: "In arid Kachchh, artisan communities preserve Ajrakh block-printing, mirror-work embroidery, and rare Rogan castor-oil painting.",
        narrationText: "In Kachchh, artisan communities preserve Ajrakh block-printing, mirror-work embroidery, and rare Rogan painting."
      },
      {
        regionId: "IN-21-387",
        title: "Pattachitra & Gotipua of Puri",
        story: "Puri's Chitrakara guilds paint intricate cloth scrolls (Pattachitra) alongside classical Odissi and Gotipua dance traditions.",
        narrationText: "Puri's artisan guilds paint intricate Pattachitra cloth scrolls alongside classical Odissi and Gotipua dance traditions."
      }
    ]
  },
  food: {
    domain: "food",
    thesis:
      "India's culinary map follows soil, monsoon, and trade: coastal coconut-rice curries, Deccan millets, Himalayan ferments, and royal court confections.",
    calloutStat: "36",
    calloutLabel: "States & UTs Mapped",
    tourStops: [
      {
        regionId: "IN-29-577",
        title: "Mysuru Pak & Palace Kitchens",
        story: "Created in the royal kitchens of Mysore Palace from gram flour, ghee, and sugar syrup, Mysuru Pak holds a Geographical Indication tag.",
        narrationText: "Created in the royal kitchens of Mysore Palace, Mysuru Pak is one of Karnataka's most celebrated confections."
      },
      {
        regionId: "IN-28-536",
        title: "Hyderabadi Dum Biryani",
        story: "Sealed with dough in heavy copper degs, Hyderabadi Dum Biryani marries Deccan spices with aromatic basmati rice.",
        narrationText: "Sealed in heavy copper pots, Hyderabadi Dum Biryani marries Deccan spices with slow-cooked aromatic basmati rice."
      },
      {
        regionId: "IN-09-157",
        title: "Lucknow's Awadhi Dum Pukht",
        story: "Lucknow's slow-cooked Awadhi traditions pair melt-in-the-mouth Galouti Kebabs with saffron-infused Sheermal.",
        narrationText: "Lucknow's Awadhi Dum Pukht traditions pair delicate Galouti Kebabs with saffron-infused Sheermal."
      },
      {
        regionId: "IN-19-342",
        title: "Kolkata's Sweet Craft",
        story: "From GI-tagged Banglar Rosogolla to Mishti Doi and Sandesh, Bengal's chhena confectionery evolved in 19th-century Kolkata.",
        narrationText: "From Banglar Rosogolla to Mishti Doi, Bengal's chhena confectionery flourished in nineteenth-century Kolkata."
      }
    ]
  },
  crops: {
    domain: "crops",
    thesis:
      "From Kashmir's saffron karewas and Assam's riverine tea gardens to Kodagu's shade-grown coffee, India's 15 agro-climatic zones shape global agriculture.",
    calloutStat: "15",
    calloutLabel: "Agro-Climatic Zones",
    tourStops: [
      {
        regionId: "IN-29-576",
        title: "Kodagu Shade-Grown Coffee",
        story: "Nestled in the Western Ghats, Kodagu produces India's prized shade-grown Arabica and Robusta coffee intercropped with black pepper and cardamom.",
        narrationText: "Nestled in the Western Ghats, Kodagu produces shade-grown coffee intercropped with black pepper and cardamom."
      },
      {
        regionId: "IN-18-310",
        title: "Upper Assam Tea Belt",
        story: "Dibrugarh's humid Brahmaputra valley plains nurture bold, malty Assam Orthodox and CTC teas.",
        narrationText: "Dibrugarh's humid Brahmaputra plains nurture bold, malty Assam Orthodox and CTC teas."
      },
      {
        regionId: "IN-28-548",
        title: "Guntur Chilli Corridor",
        story: "Guntur hosts Asia's largest chilli market, famed for fiery, deep-red GI-tagged Guntur Sannam chillies.",
        narrationText: "Guntur hosts Asia's largest chilli market, famed for deep-red Guntur Sannam chillies."
      },
      {
        regionId: "IN-27-528",
        title: "Ratnagiri Alphonso Orchards",
        story: "Lateritic coastal hills of Ratnagiri yield GI-tagged Alphonso mangoes prized for their rich aroma and saffron-gold pulp.",
        narrationText: "Lateritic coastal hills of Ratnagiri yield prized GI-tagged Alphonso mangoes."
      }
    ]
  },
  "stones-and-rocks": {
    domain: "stones-and-rocks",
    thesis:
      "India's bedrock spans 3-billion-year-old Archaean cratons, 66-million-year-old Deccan flood basalts, Proterozoic marble-sandstone basins, and rising Himalayan fold belts.",
    calloutStat: "3.0B+",
    calloutLabel: "Years of Bedrock",
    tourStops: [
      {
        regionId: "IN-29-572",
        title: "Lalbagh Peninsular Gneiss",
        story: "Bengaluru's Lalbagh Hill exposes 3-billion-year-old Archaean Peninsular Gneiss, designated a National Geological Monument by the Geological Survey of India.",
        narrationText: "Bengaluru's Lalbagh Hill exposes three-billion-year-old Peninsular Gneiss, a National Geological Monument."
      },
      {
        regionId: "IN-08-115",
        title: "Makrana Marble of Nagaur",
        story: "Pure calcitic white Makrana Marble from Rajasthan's Delhi Supergroup is recognised as a Global Heritage Stone Resource.",
        narrationText: "Makrana Marble from Nagaur in Rajasthan is recognised as a Global Heritage Stone Resource."
      },
      {
        regionId: "IN-27-515",
        title: "Deccan Flood Basalt Traps",
        story: "Stratified Cretaceous-Paleogene Deccan Basalt flows in Maharashtra's Aurangabad region were carved into the monolithic cave temples of Ellora and Ajanta.",
        narrationText: "Stratified Deccan Basalt flows in Maharashtra were carved into the monolithic cave temples of Ellora and Ajanta."
      },
      {
        regionId: "IN-23-451",
        title: "Bhedaghat Marble Cliffs",
        story: "Along the Narmada River near Jabalpur, towering magnesian dolomitic marble cliffs record ancient Proterozoic marine sedimentation.",
        narrationText: "Along the Narmada River near Jabalpur, towering dolomitic marble cliffs record ancient marine sedimentation."
      }
    ]
  },
  "mines-and-minerals": {
    domain: "mines-and-minerals",
    thesis:
      "India's mineral wealth concentrates in ancient Precambrian shield provinces: Chota Nagpur coking coal, Odisha-Chhattisgarh iron-bauxite belts, and Dharwar gold.",
    calloutStat: "5",
    calloutLabel: "Major Mineral Belts",
    tourStops: [
      {
        regionId: "IN-20-355",
        title: "Jharia Coalfield, Dhanbad",
        story: "Located in the Damodar Valley Gondwana basin, Jharia is India's premier source of prime coking coal.",
        narrationText: "Located in the Damodar Valley, Jharia in Dhanbad is India's premier source of prime coking coal."
      },
      {
        regionId: "IN-29-565",
        title: "Ballari–Hosapete Iron Belt",
        story: "The Sandur schist belt of Ballari hosts high-grade haematite iron ore and manganese deposits in the Dharwar Craton.",
        narrationText: "The Sandur schist belt of Ballari hosts high-grade haematite iron ore and manganese deposits."
      },
      {
        regionId: "IN-29-581",
        title: "Kolar Gold Fields",
        story: "Historic Archaean lode gold deposits in the Eastern Dharwar Craton made Kolar one of the world's deepest gold mining districts.",
        narrationText: "Historic Archaean lode gold deposits made Kolar one of the world's deepest gold mining districts."
      },
      {
        regionId: "IN-23-426",
        title: "Panna Diamond Belt",
        story: "The Majhgawan kimberlite-lamproite pipe in Panna is India's only active primary diamond-bearing pipe.",
        narrationText: "The Majhgawan pipe in Panna is India's only active primary diamond-bearing pipe."
      }
    ]
  },
  "soils-of-india": {
    domain: "soils-of-india",
    thesis:
      "ICAR NBSS&LUP maps six dominant Indian soil orders: Indo-Gangetic alluvium, self-ploughing Deccan Black Regur, crystalline red-yellow loams, monsoon-leached laterites, Thar arid sands, and Himalayan montane loams.",
    calloutStat: "6",
    calloutLabel: "Major Soil Orders",
    tourStops: [
      {
        regionId: "IN-03-035",
        title: "Indo-Gangetic Alluvium, Amritsar",
        story: "Deep calcareous Khadar and Bhangar alluvial loams deposited by Himalayan rivers power India's northern grain belt.",
        narrationText: "Deep calcareous alluvial loams in Amritsar power India's northern grain belt."
      },
      {
        regionId: "IN-27-513",
        title: "Deccan Black Regur, Nagpur",
        story: "Moisture-retentive Deccan Black Regur Vertisols swell in monsoon rain and crack in summer, supporting cotton and citrus.",
        narrationText: "Moisture-retentive Deccan Black Regur soils in Nagpur support cotton and citrus."
      },
      {
        regionId: "IN-08-114",
        title: "Thar Arid Sands, Jaisalmer",
        story: "Wind-blown calcareous sandy Aridisols of the Thar Desert require drought-adapted millets and canal irrigation.",
        narrationText: "Wind-blown calcareous sandy soils of Jaisalmer characterise the Thar Desert."
      },
      {
        regionId: "IN-32-595",
        title: "Monsoon Laterite, Ernakulam",
        story: "Intense tropical monsoon leaching concentrates iron and aluminium oxides into porous Kerala laterite soils.",
        narrationText: "Intense monsoon leaching forms Kerala's iron-rich laterite soils in Ernakulam."
      }
    ]
  },
  "industries-of-india": {
    domain: "industries-of-india",
    thesis:
      "India's industrial geography bridges resource-anchored Chota Nagpur steel belts, western petrochemical-textile corridors, and southern automotive, electronics, and software hubs.",
    calloutStat: "6",
    calloutLabel: "Core Industrial Sectors",
    tourStops: [
      {
        regionId: "IN-29-572",
        title: "Bengaluru IT & Aerospace Hub",
        story: "Bengaluru anchors India's software exports, semiconductor design, biotech, and aerospace manufacturing.",
        narrationText: "Bengaluru anchors India's software, semiconductor design, biotech, and aerospace industries."
      },
      {
        regionId: "IN-33-603",
        title: "Chennai–Sriperumbudur Auto Corridor",
        story: "Chennai's industrial belt is South Asia's largest automotive, EV, and electronics assembly corridor.",
        narrationText: "Chennai's Sriperumbudur corridor is South Asia's largest automotive and electronics hub."
      },
      {
        regionId: "IN-24-492",
        title: "Surat Diamond & Textile Belt",
        story: "Surat processes over ninety percent of the world's rough diamonds alongside a massive synthetic textile cluster.",
        narrationText: "Surat processes over ninety percent of the world's rough diamonds alongside synthetic textiles."
      },
      {
        regionId: "IN-20-357",
        title: "Jamshedpur Steel City",
        story: "East Singhbhum's Jamshedpur is India's first planned integrated steel city, founded near Chota Nagpur iron and coal.",
        narrationText: "Jamshedpur is India's first planned integrated steel city in the Chota Nagpur mineral belt."
      }
    ]
  },
  "wildlife-and-fauna": {
    domain: "wildlife-and-fauna",
    thesis:
      "From Ladakh's Snow Leopards and Assam's One-Horned Rhinoceroses to Gir's Asiatic Lions and Western Ghats endemics, India's protected network spans four global biodiversity hotspots.",
    calloutStat: "106",
    calloutLabel: "National Parks",
    tourStops: [
      {
        regionId: "IN-18-313",
        title: "Kaziranga One-Horned Rhino",
        story: "Kaziranga's Brahmaputra floodplains safeguard two-thirds of the world's Greater One-Horned Rhinoceroses.",
        narrationText: "Kaziranga safeguards two-thirds of the world's Greater One-Horned Rhinoceroses."
      },
      {
        regionId: "IN-24-479",
        title: "Gir Asiatic Lion Sanctuary",
        story: "Junagadh's Gir Forest is the sole remaining wild habitat of the endangered Asiatic Lion.",
        narrationText: "Gir Forest in Junagadh is the sole remaining wild habitat of the Asiatic Lion."
      },
      {
        regionId: "IN-05-066",
        title: "Jim Corbett Tiger Reserve",
        story: "Established in 1936 in Nainital's Himalayan foothills, Corbett is India's oldest national park and Project Tiger cradle.",
        narrationText: "Jim Corbett National Park in Nainital is India's oldest national park."
      },
      {
        regionId: "IN-32-593",
        title: "Silent Valley Lion-Tailed Macaque",
        story: "Palakkad's undisturbed Silent Valley rainforest shelters the endangered Lion-tailed Macaque.",
        narrationText: "Silent Valley in Palakkad shelters the endangered Lion-tailed Macaque."
      }
    ]
  },
  "birds-of-india": {
    domain: "birds-of-india",
    thesis:
      "Lying along the Central Asian Flyway, India hosts over 1,300 bird species across Ramsar wetlands, brackish coastal lagoons, Thar grasslands, and Himalayan hornbill forests.",
    calloutStat: "1,300+",
    calloutLabel: "Avian Species",
    tourStops: [
      {
        regionId: "IN-08-105",
        title: "Keoladeo Wetland, Bharatpur",
        story: "Keoladeo National Park is a UNESCO World Heritage marshland hosting over 370 resident and migratory bird species.",
        narrationText: "Keoladeo National Park in Bharatpur hosts over three hundred seventy bird species."
      },
      {
        regionId: "IN-21-386",
        title: "Chilika Lagoon Flamingos",
        story: "Asia's largest brackish lagoon welcomes over a million wintering waterfowl and Greater Flamingos each season.",
        narrationText: "Chilika Lagoon welcomes over a million wintering waterfowl and Greater Flamingos."
      },
      {
        regionId: "IN-24-468",
        title: "Kachchh Flamingo City",
        story: "The seasonal salt marshes of the Great Rann of Kachchh host India's largest Flamingo breeding colony.",
        narrationText: "The Great Rann of Kachchh hosts India's largest Flamingo breeding colony."
      },
      {
        regionId: "IN-08-114",
        title: "Thar Great Indian Bustard",
        story: "Desert National Park in Jaisalmer is the primary sanctuary for the critically endangered Great Indian Bustard.",
        narrationText: "Desert National Park in Jaisalmer protects the critically endangered Great Indian Bustard."
      }
    ]
  },
  "vegetation-and-forests": {
    domain: "vegetation-and-forests",
    thesis:
      "Rainfall, altitude, and coastal tides divide India's natural vegetation into five major biomes: tropical evergreen rainforests, monsoon deciduous teak-sal belts, thorn scrub, montane shola-conifers, and delta mangroves.",
    calloutStat: "5",
    calloutLabel: "Major Forest Biomes",
    tourStops: [
      {
        regionId: "IN-32-593",
        title: "Silent Valley Tropical Evergreen",
        story: "Receiving over 4,000 mm of monsoon rain, Silent Valley preserves towering Dipterocarp evergreen rainforests.",
        narrationText: "Silent Valley in Kerala preserves towering tropical wet evergreen rainforests."
      },
      {
        regionId: "IN-33-611",
        title: "Nilgiri Shola-Grassland Mosaic",
        story: "Above 1,800 metres in the Nilgiris, stunted evergreen Shola pockets alternate with rolling montane grasslands.",
        narrationText: "In the Nilgiris, stunted evergreen Shola forests alternate with rolling montane grasslands."
      },
      {
        regionId: "IN-05-057",
        title: "Valley of Flowers Alpine Meadows",
        story: "Chamoli's Valley of Flowers transitions from Himalayan birch-rhododendron forests to seasonal alpine meadows.",
        narrationText: "Chamoli's Valley of Flowers transitions from birch forests to seasonal alpine meadows."
      },
      {
        regionId: "IN-28-545",
        title: "Coringa Mangrove Estuary",
        story: "At the Godavari delta in East Godavari, Coringa forms India's second-largest tidal mangrove ecosystem.",
        narrationText: "Coringa in East Godavari forms India's second-largest tidal mangrove ecosystem."
      }
    ]
  },
  "centre-elections": {
    domain: "centre-elections",
    thesis:
      "Scrub all 18 Lok Sabha General Elections (1952–2024), Union Governments formed, Prime Ministers, and Rajya Sabha state representation.",
    calloutStat: "18",
    calloutLabel: "Lok Sabha Elections (1952–2024)",
    tourStops: [
      {
        regionId: "IN-07-094",
        title: "Parliament of India, New Delhi",
        story: "Seat of the 543-member Lok Sabha and 245-member Rajya Sabha, anchoring India's Union Parliament since 1952.",
        narrationText: "New Delhi houses the Lok Sabha and Rajya Sabha, anchoring India's Union Parliament since 1952."
      }
    ]
  },
  "state-elections": {
    domain: "state-elections",
    thesis:
      "Track India's State Vidhan Sabha (Legislative Assembly) eras from 1952 inaugural Congress assemblies and 1957 Kerala CPI to 1967 SVD coalitions and today's multi-party federal landscape.",
    calloutStat: "31",
    calloutLabel: "State & UT Legislatures",
    tourStops: [
      {
        regionId: "IN-32-601",
        title: "Kerala Vidhan Sabha, Thiruvananthapuram",
        story: "In 1957, Kerala's Vidhan Sabha elected the world's first democratically elected Communist state government.",
        narrationText: "In 1957, Kerala's Vidhan Sabha elected the world's first democratically elected Communist state government."
      },
      {
        regionId: "IN-33-603",
        title: "Tamil Nadu Vidhan Sabha, Chennai",
        story: "Since 1967, Tamil Nadu's 234-seat Vidhan Sabha has been shaped by Dravidian parties DMK and AIADMK.",
        narrationText: "Since 1967, Tamil Nadu's Vidhan Sabha has been shaped by Dravidian parties."
      },
      {
        regionId: "IN-19-342",
        title: "West Bengal Vidhan Sabha, Kolkata",
        story: "West Bengal's 294-seat assembly saw 34 years of Left Front governance (1977–2011) followed by Trinamool Congress mandates.",
        narrationText: "West Bengal's assembly saw thirty-four years of Left Front governance followed by Trinamool Congress mandates."
      },
      {
        regionId: "IN-09-157",
        title: "Uttar Pradesh Vidhan Sabha, Lucknow",
        story: "India's largest bicameral state legislature comprises a 403-seat Vidhan Sabha and 100-seat Vidhan Parishad.",
        narrationText: "Uttar Pradesh has India's largest state legislature with four hundred three Vidhan Sabha seats."
      }
    ]
  },
  textiles: {
    domain: "textiles",
    thesis: "From Kashmiri Pashmina and Banarasi brocade to Pochampally Ikat and golden Assam Muga silk, India’s weaving clusters map centuries of climate, fiber, and royal patronage.",
    calloutStat: "20",
    calloutLabel: "GI Textile Clusters Mapped",
    tourStops: [
      {
        regionId: "IN-09-197",
        title: "Banarasi Silk & Brocade, Varanasi",
        story: "Woven with intricate gold and silver zari motifs inspired by Mughal florals, Banarasi silk remains one of India’s most celebrated GI textiles.",
        narrationText: "Varanasi is renowned for Banarasi silk and brocade, woven with intricate gold and silver zari motifs."
      },
      {
        regionId: "IN-33-604",
        title: "Kanchipuram Silk, Tamil Nadu",
        story: "Heavyweight mulberry silk sarees with contrasting korvai borders and temple zari woven by the artisan guilds of Kanchipuram.",
        narrationText: "Kanchipuram silk is prized for its heavyweight mulberry yarn, contrasting borders, and temple zari."
      },
      {
        regionId: "IN-28-536",
        title: "Pochampally Double Ikat, Telangana",
        story: "Resist-dyed warp and weft threads create crisp geometric patterns before they ever touch the handloom.",
        narrationText: "Pochampally double ikat uses resist-dyed warp and weft threads to form geometric motifs on the handloom."
      },
      {
        regionId: "IN-18-322",
        title: "Golden Muga Silk, Sualkuchi",
        story: "Found nowhere else on Earth, Assam’s naturally shimmering golden Muga silk deepens in lustre with every wash.",
        narrationText: "Assam’s golden Muga silk, woven in Sualkuchi, is unique to the Brahmaputra valley and deepens in lustre over time."
      }
    ]
  },
  biodiversity: {
    domain: "biodiversity",
    thesis: "Spanning alpine cold deserts, mangrove deltas, floating lake parks, and tropical evergreen corridors, India holds four global biodiversity hotspots.",
    calloutStat: "20",
    calloutLabel: "Reserves & Ramsar Wetlands",
    tourStops: [
      {
        regionId: "IN-33-611",
        title: "Nilgiri Biosphere Reserve",
        story: "India’s first biosphere reserve (1986), linking Western Ghats shola forests and grasslands across Tamil Nadu, Kerala, and Karnataka.",
        narrationText: "The Nilgiri Biosphere Reserve, established in 1986, protects the shola forests and grasslands of the Western Ghats."
      },
      {
        regionId: "IN-19-343",
        title: "Sundarbans Mangrove Delta",
        story: "The world’s largest contiguous mangrove forest, sheltering Royal Bengal tigers across tidal estuaries.",
        narrationText: "The Sundarbans in West Bengal form the world’s largest mangrove delta and home to the Royal Bengal tiger."
      },
      {
        regionId: "IN-14-275",
        title: "Loktak Lake & Keibul Lamjao",
        story: "Home to the world’s only floating national park (phumdis) and the last natural habitat of the endangered Sangai deer.",
        narrationText: "Loktak Lake in Manipur hosts the world’s only floating national park and protects the endangered Sangai deer."
      },
      {
        regionId: "IN-21-385",
        title: "Chilika Lagoon, Odisha",
        story: "Asia’s largest brackish water lagoon, supporting Irrawaddy dolphins and millions of migratory waterbirds.",
        narrationText: "Chilika Lake in Odisha is Asia’s largest brackish water lagoon, vital for Irrawaddy dolphins and migratory birds."
      }
    ]
  }
};

export const CENTRE_ELECTIONS_CHRONICLES: Record<number, YearChronicle> = {
  1952: { year: 1952, headline: "1st Lok Sabha — Jawaharlal Nehru", summary: "Indian National Congress wins 364/489 seats in India's inaugural general election alongside State Vidhan Sabhas.", keyChanges: ["First universal adult franchise election", "PM Jawaharlal Nehru", "Inaugural Rajya Sabha constituted"], focusRegionId: "IN-07-094", narrationText: "1952. Indian National Congress wins the first Lok Sabha election under Prime Minister Jawaharlal Nehru." },
  1957: { year: 1957, headline: "2nd Lok Sabha — Jawaharlal Nehru", summary: "Congress wins 371/494 seats at the Centre while Kerala Vidhan Sabha elects the world's first Communist state government.", keyChanges: ["PM Jawaharlal Nehru re-elected", "CPI forms Kerala Vidhan Sabha government"], focusRegionId: "IN-07-094", narrationText: "1957. Congress retains the second Lok Sabha, while Kerala elects a Communist state government." },
  1962: { year: 1962, headline: "3rd Lok Sabha — Jawaharlal Nehru", summary: "Congress wins 361/494 seats; Nehru leads the third Lok Sabha, succeeded later in the term by Lal Bahadur Shastri and Indira Gandhi.", keyChanges: ["3rd Lok Sabha formed", "PM Jawaharlal Nehru (later Shastri & Indira Gandhi)"], focusRegionId: "IN-07-094", narrationText: "1962. Congress wins the third Lok Sabha election under Prime Minister Jawaharlal Nehru." },
  1967: { year: 1967, headline: "4th Lok Sabha — Indira Gandhi", summary: "Congress holds the Centre (283/520) under Indira Gandhi while non-Congress coalitions sweep multiple State Vidhan Sabhas.", keyChanges: ["PM Indira Gandhi", "SVD & DMK win key Vidhan Sabhas"], focusRegionId: "IN-07-094", narrationText: "1967. Indira Gandhi leads Congress at the Centre while opposition coalitions win several state assemblies." },
  1971: { year: 1971, headline: "5th Lok Sabha — Indira Gandhi", summary: "INC(R) wins a 352/518 two-thirds majority, decoupling Lok Sabha polls from most Vidhan Sabha schedules.", keyChanges: ["INC(R) wins 352 seats", "Lok Sabha & Vidhan Sabha cycles delinked"], focusRegionId: "IN-07-094", narrationText: "1971. Indira Gandhi wins a two-thirds majority in the fifth Lok Sabha." },
  1977: { year: 1977, headline: "6th Lok Sabha — Morarji Desai", summary: "Janata Party wins 295/542 seats, forming India's first non-Congress Union Government under Morarji Desai.", keyChanges: ["First non-Congress Centre government", "PM Morarji Desai"], focusRegionId: "IN-07-094", narrationText: "1977. The Janata Party forms India's first non-Congress Union Government under Morarji Desai." },
  1980: { year: 1980, headline: "7th Lok Sabha — Indira Gandhi", summary: "Indira Gandhi's INC(I) returns to power with 353/529 seats in the 7th Lok Sabha.", keyChanges: ["PM Indira Gandhi returns", "353/529 Lok Sabha seats"], focusRegionId: "IN-07-094", narrationText: "1980. Indira Gandhi returns to power with 353 seats in the seventh Lok Sabha." },
  1984: { year: 1984, headline: "8th Lok Sabha — Rajiv Gandhi", summary: "Congress wins an all-time record 414/541 Lok Sabha seats under Prime Minister Rajiv Gandhi.", keyChanges: ["Record 414 Lok Sabha seats", "PM Rajiv Gandhi"], focusRegionId: "IN-07-094", narrationText: "1984. Rajiv Gandhi leads Congress to an all-time record of 414 Lok Sabha seats." },
  1989: { year: 1989, headline: "9th Lok Sabha — V. P. Singh", summary: "V. P. Singh's National Front forms a coalition government, ushering in India's multi-party coalition era.", keyChanges: ["National Front coalition", "PM V. P. Singh"], focusRegionId: "IN-07-094", narrationText: "1989. V. P. Singh's National Front ushers in India's coalition era." },
  1991: { year: 1991, headline: "10th Lok Sabha — P. V. Narasimha Rao", summary: "Congress forms a minority government under P. V. Narasimha Rao, launching India's 1991 economic liberalisation.", keyChanges: ["PM P. V. Narasimha Rao", "1991 economic reforms"], focusRegionId: "IN-07-094", narrationText: "1991. P. V. Narasimha Rao forms a Congress minority government and launches economic liberalisation." },
  1996: { year: 1996, headline: "11th Lok Sabha — United Front", summary: "Following Atal Bihari Vajpayee's 13-day government, the 13-party United Front forms the Union Government.", keyChanges: ["13-day Vajpayee govt", "United Front (Deve Gowda & Gujral)"], focusRegionId: "IN-07-094", narrationText: "1996. A hung eleventh Lok Sabha leads to the 13-party United Front coalition government." },
  1998: { year: 1998, headline: "12th Lok Sabha — Atal Bihari Vajpayee", summary: "BJP-led NDA forms the Union Government under Prime Minister Atal Bihari Vajpayee.", keyChanges: ["NDA coalition formed", "PM Atal Bihari Vajpayee"], focusRegionId: "IN-07-094", narrationText: "1998. Atal Bihari Vajpayee forms the BJP-led NDA coalition government." },
  1999: { year: 1999, headline: "13th Lok Sabha — Atal Bihari Vajpayee", summary: "The 24-party NDA wins 303/543 seats, completing India's first full-term non-Congress coalition government.", keyChanges: ["NDA wins 303 seats", "Full 5-year coalition term"], focusRegionId: "IN-07-094", narrationText: "1999. The NDA wins 303 seats under Prime Minister Atal Bihari Vajpayee." },
  2004: { year: 2004, headline: "14th Lok Sabha — Manmohan Singh", summary: "Congress-led UPA forms the government under Prime Minister Manmohan Singh; EVMs used nationwide.", keyChanges: ["UPA coalition", "PM Manmohan Singh", "Nationwide EVMs"], focusRegionId: "IN-07-094", narrationText: "2004. The UPA coalition forms the government under Prime Minister Manmohan Singh." },
  2009: { year: 2009, headline: "15th Lok Sabha — Manmohan Singh", summary: "UPA wins 262/543 seats, returning Prime Minister Manmohan Singh for a second full term.", keyChanges: ["UPA-II formed", "PM Manmohan Singh"], focusRegionId: "IN-07-094", narrationText: "2009. Manmohan Singh returns as Prime Minister in the fifteenth Lok Sabha." },
  2014: { year: 2014, headline: "16th Lok Sabha — Narendra Modi", summary: "BJP wins 282/543 seats (NDA 336), India's first single-party majority since 1984; Narendra Modi becomes PM.", keyChanges: ["BJP single-party majority (282)", "PM Narendra Modi"], focusRegionId: "IN-07-094", narrationText: "2014. Narendra Modi becomes Prime Minister as the BJP wins a single-party majority." },
  2019: { year: 2019, headline: "17th Lok Sabha — Narendra Modi", summary: "BJP expands to 303/543 seats (NDA 353), returning Narendra Modi as Prime Minister.", keyChanges: ["BJP wins 303 seats", "PM Narendra Modi"], focusRegionId: "IN-07-094", narrationText: "2019. Narendra Modi returns as Prime Minister with 303 BJP seats in the seventeenth Lok Sabha." },
  2024: { year: 2024, headline: "18th Lok Sabha — Narendra Modi (NDA)", summary: "NDA wins 293/543 seats (BJP 240, INDIA bloc 234); Narendra Modi forms a coalition Union Government.", keyChanges: ["NDA 293 vs INDIA bloc 234", "PM Narendra Modi coalition term"], focusRegionId: "IN-07-094", narrationText: "2024. The NDA wins 293 seats in the eighteenth Lok Sabha under Prime Minister Narendra Modi." }
};

export const STATE_ELECTIONS_CHRONICLES: Record<number, YearChronicle> = {
  1952: { year: 1952, headline: "Inaugural State Vidhan Sabhas (1952)", summary: "Indian National Congress sweeps inaugural Part A and Part B State Legislative Assemblies across India.", keyChanges: ["First State Vidhan Sabhas", "Congress majorities in states"], focusRegionId: "IN-09-157", narrationText: "1952. Inaugural State Vidhan Sabhas are elected across India under universal adult franchise." },
  1957: { year: 1957, headline: "Kerala CPI Milestone (1957)", summary: "While Congress holds most states, Kerala elects the world's first Communist state government under E. M. S. Namboodiripad.", keyChanges: ["Kerala CPI government", "First non-Congress state ministry"], focusRegionId: "IN-32-601", narrationText: "1957. Kerala's Vidhan Sabha elects the world's first democratically elected Communist state government." },
  1967: { year: 1967, headline: "Non-Congress SVD & DMK Wave (1967)", summary: "DMK sweeps Madras State and Samyukta Vidhayak Dal coalitions win UP, Bihar, Punjab, West Bengal, and Odisha.", keyChanges: ["DMK wins Tamil Nadu", "SVD coalitions across northern states"], focusRegionId: "IN-33-603", narrationText: "1967. Non-Congress coalitions and the DMK in Tamil Nadu transform India's state assembly politics." },
  1977: { year: 1977, headline: "Janata & Left Front State Era (1977)", summary: "Janata Party sweeps northern Vidhan Sabhas while CPI(M)-led Left Front begins a 34-year tenure in West Bengal.", keyChanges: ["Left Front begins 34-year WB rule", "AIADMK wins Tamil Nadu"], focusRegionId: "IN-19-342", narrationText: "1977. Janata Party wins northern state assemblies while the Left Front takes office in West Bengal." },
  1989: { year: 1989, headline: "Regional Pluralism in States (1989–91)", summary: "Regional forces—TDP, AGP, DMK, Shiv Sena, SP, BSP, and Janata Dal—anchor State Vidhan Sabhas.", keyChanges: ["Rise of regional state parties", "Competitive multi-party assemblies"], focusRegionId: "IN-28-536", narrationText: "1989 to 1991. Regional parties become decisive forces across State Vidhan Sabhas." },
  1999: { year: 1999, headline: "New State Assemblies (1999–2000)", summary: "Chhattisgarh, Uttarakhand, and Jharkhand constitute new State Vidhan Sabhas in November 2000.", keyChanges: ["3 new state assemblies", "Coalition-era state governance"], focusRegionId: "IN-22-410", narrationText: "1999 to 2000. New State Vidhan Sabhas are formed for Chhattisgarh, Uttarakhand, and Jharkhand." },
  2009: { year: 2009, headline: "2009–2010 State Assembly Shifts", summary: "UPA, NDA, and regional parties (BJD, AIADMK, JD(U), BSP) govern major Indian states.", keyChanges: ["BJD & JD(U) state mandates", "Regional consolidation"], focusRegionId: "IN-21-386", narrationText: "2009 to 2010. UPA, NDA, and strong regional parties govern major State Vidhan Sabhas." },
  2011: { year: 2011, headline: "2011 Vidhan Sabhas — WB, TN, KL, AS, PY", summary: "Trinamool Congress ends 34 years of Left Front rule in West Bengal; AIADMK wins TN; UDF wins Kerala.", keyChanges: ["TMC wins West Bengal", "AIADMK wins Tamil Nadu", "UDF wins Kerala"], focusRegionId: "IN-19-342", narrationText: "2011. Trinamool Congress ends thirty-four years of Left Front rule in West Bengal." },
  2014: { year: 2014, headline: "Telangana & NDA State Expansion (2014–15)", summary: "Telangana forms its inaugural Vidhan Sabha under TRS, AAP wins Delhi, and BJP-NDA expands across MH, HR, JH.", keyChanges: ["Telangana 1st Vidhan Sabha", "NDA wins MH, HR, JH"], focusRegionId: "IN-28-536", narrationText: "2014 to 2015. Telangana forms its first Vidhan Sabha while BJP-NDA expands across several states." },
  2016: { year: 2016, headline: "2016 Vidhan Sabhas — AS, WB, TN, KL, PY", summary: "BJP forms its first Assam government, TMC retains West Bengal, AIADMK retains TN, and LDF wins Kerala.", keyChanges: ["BJP wins Assam", "TMC & AIADMK retain states", "LDF wins Kerala"], focusRegionId: "IN-18-321", narrationText: "2016. BJP forms its first government in Assam while TMC and AIADMK retain West Bengal and Tamil Nadu." },
  2018: { year: 2018, headline: "2018 Vidhan Sabhas — KA, MP, RJ, CG, TS", summary: "Congress wins MP, Rajasthan, and Chhattisgarh; JD(S)-Congress governs Karnataka; TRS retains Telangana.", keyChanges: ["Congress wins MP, RJ, CG", "TRS retains Telangana"], focusRegionId: "IN-29-572", narrationText: "2018. Congress wins Madhya Pradesh, Rajasthan, and Chhattisgarh while TRS retains Telangana." },
  2019: { year: 2019, headline: "2019–2020 Diverse Federal Mandates", summary: "YSRCP sweeps Andhra Pradesh, BJD holds Odisha, MVA forms Maharashtra govt, and JMM wins Jharkhand.", keyChanges: ["YSRCP wins AP", "MVA in Maharashtra", "JMM wins Jharkhand"], focusRegionId: "IN-27-519", narrationText: "2019 to 2020. Voters deliver distinct state mandates in Andhra Pradesh, Odisha, Maharashtra, and Jharkhand." },
  2021: { year: 2021, headline: "2021 Vidhan Sabhas — WB, TN, KL, AS, PY", summary: "TMC wins third term in West Bengal, DMK returns in Tamil Nadu, LDF retains Kerala, and NDA holds Assam.", keyChanges: ["TMC 3rd term in WB", "DMK wins Tamil Nadu", "LDF retains Kerala"], focusRegionId: "IN-33-603", narrationText: "2021. TMC wins a third term in West Bengal, DMK returns in Tamil Nadu, and LDF retains Kerala." },
  2022: { year: 2022, headline: "2022 Vidhan Sabhas — UP, PB, GJ, HP, UK, GA", summary: "BJP retains UP, Gujarat, Uttarakhand, Goa, and Manipur; AAP sweeps Punjab; Congress wins Himachal Pradesh.", keyChanges: ["BJP retains UP & Gujarat", "AAP sweeps Punjab", "Congress wins HP"], focusRegionId: "IN-09-157", narrationText: "2022. BJP retains Uttar Pradesh and Gujarat while AAP sweeps Punjab." },
  2023: { year: 2023, headline: "2023 Vidhan Sabhas — KA, MP, RJ, CG, TS", summary: "Congress wins Karnataka and Telangana; BJP wins Madhya Pradesh, Rajasthan, and Chhattisgarh; ZPM wins Mizoram.", keyChanges: ["Congress wins KA & TS", "BJP wins MP, RJ, CG"], focusRegionId: "IN-29-572", narrationText: "2023. Congress wins Karnataka and Telangana while BJP wins Madhya Pradesh, Rajasthan, and Chhattisgarh." },
  2024: { year: 2024, headline: "2024 State Vidhan Sabhas", summary: "NDA wins Andhra Pradesh, Odisha, Haryana, and Maharashtra; JMM wins Jharkhand; JKNC-INC wins Jammu & Kashmir.", keyChanges: ["NDA wins AP, OD, HR, MH", "JMM & JKNC mandates"], focusRegionId: "IN-21-386", narrationText: "2024. NDA wins Andhra Pradesh, Odisha, Haryana, and Maharashtra while JMM and JKNC win Jharkhand and Jammu and Kashmir." },
  2026: { year: 2026, headline: "2026 Current State Vidhan Sabhas (All 31 Legislatures)", summary: "Current ruling parties and Chief Ministers across all 28 States and 3 Union Territory Vidhan Sabhas.", keyChanges: ["All 31 legislatures mapped", "Verified Chief Ministers & parties"], focusRegionId: "IN-09-157", narrationText: "2026. Explore the current Chief Ministers and ruling parties across all thirty-one Indian state and territory legislatures." }
};

export const POLITIES_CHRONICLES: Record<number, YearChronicle> = {
  300: {
    year: 300,
    headline: "Classical India Threshold (300 CE)",
    summary: "At the dawn of the Classical Age, the early Guptas of Magadha, Vakatakas of the Deccan, Western Kshatrapas, Pallavas, and Tamil Sangam kingdoms shaped the subcontinent.",
    keyChanges: ["Early Gupta rise in Magadha", "Vakataka heartland in the Deccan", "Pallavas & Sangam kingdoms in the South"],
    focusRegionId: "IN-10-229",
    narrationText: "300 CE. At the threshold of India’s Classical Age, the Guptas, Vakatakas, Western Kshatrapas, Pallavas, and Tamil Sangam kingdoms span the subcontinent."
  },
  500: {
    year: 500,
    headline: "Gupta Golden Age & Regional Kingdoms (500 CE)",
    summary: "Classical Sanskrit literature, Nalanda monastic scholarship, and Ajanta cave murals flourished under the Guptas, Vakatakas, Maitrakas, and Pallavas.",
    keyChanges: ["Gupta Golden Age in northern India", "Vakataka patronage of Ajanta", "Maitrakas of Vallabhi & early Pallavas"],
    focusRegionId: "IN-10-229",
    narrationText: "500 CE. The Gupta Empire and Vakatakas anchor India’s Classical Age alongside the Maitrakas of Vallabhi, Pallavas, and Kamarupa."
  },
  750: {
    year: 750,
    headline: "Tripartite Struggle & Early Medieval India (750 CE)",
    summary: "The Gurjara-Pratiharas, Palas, and Rashtrakutas contested Kannauj while the Pallavas and Karkotas anchored southern and Himalayan India.",
    keyChanges: ["Tripartite Struggle for Kannauj", "Rashtrakuta Ellora Kailasa era", "Pala patronage of Nalanda & Vikramashila"],
    focusRegionId: "IN-09-157",
    narrationText: "750 CE. The Gurjara-Pratiharas, Palas, and Rashtrakutas contest northern India while the Pallavas flourish in the south."
  },
  1025: {
    year: 1025,
    headline: "Imperial Cholas, Paramaras & Chandellas (1025 CE)",
    summary: "The Chola Empire reached its maritime zenith under Rajendra I, balancing Western Chalukyas, Paramaras, Solankis, Chandellas, and Palas.",
    keyChanges: ["Chola naval supremacy across the Bay of Bengal", "Brihadisvara & Khajuraho temple age", "Western Chalukyas of Kalyani"],
    focusRegionId: "IN-33-603",
    narrationText: "1025 CE. The Chola Empire reaches its maritime peak under Rajendra the First alongside the Chalukyas, Paramaras, and Palas."
  },
  1250: {
    year: 1250,
    headline: "Delhi Sultanate, Kakatiyas, Hoysalas & Ahoms (1250 CE)",
    summary: "The Mamluk Delhi Sultanate ruled northern India while Kakatiyas, Hoysalas, Eastern Gangas (Konark), and the newly founded Ahom Kingdom thrived.",
    keyChanges: ["Mamluk Delhi Sultanate in the north", "Kakatiya Warangal & Hoysala temples", "Konark Sun Temple & Ahom Kingdom (est. 1228)"],
    focusRegionId: "IN-07-094",
    narrationText: "1250 CE. The Delhi Sultanate governs the north while Kakatiyas, Hoysalas, Eastern Gangas, and the Ahom Kingdom shape peninsular and eastern India."
  },
  1526: {
    year: 1526,
    headline: "Vijayanagara Zenith & First Battle of Panipat (1526)",
    summary: "Babur founded the Mughal Empire at Panipat while the Vijayanagara Empire peaked under Sri Krishnadevaraya alongside Deccan and regional sultanates.",
    keyChanges: ["First Battle of Panipat (1526)", "Vijayanagara peak under Krishnadevaraya", "Deccan, Gujarat & Bengal Sultanates"],
    focusRegionId: "IN-29-572",
    narrationText: "1526. Babur wins the First Battle of Panipat to found Mughal rule, while the Vijayanagara Empire flourishes under Krishnadevaraya in the south."
  },
  1600: {
    year: 1600,
    headline: "Akbar’s Mughal Empire & Deccan Sultanates (1600)",
    summary: "Akbar consolidated Mughal administrative subahs and Rajput alliances while Bijapur, Golconda, Ahmadnagar, and southern Nayak kingdoms governed the Deccan and south.",
    keyChanges: ["Akbar’s subah & Zabt revenue reforms", "Qutb Shahi Hyderabad (founded 1591)", "Nayak kingdoms of Tamil Nadu"],
    focusRegionId: "IN-09-146",
    narrationText: "1600. Akbar consolidates the Mughal Empire across northern India while the Deccan Sultanates and Nayak kingdoms thrive in the south."
  },
  1700: {
    year: 1700,
    headline: "Mughal Empire, Maratha Swarajya & Regional Kingdoms",
    summary: "The Mughal Empire reaches its widest territorial span under Aurangzeb, while Maratha Swarajya, Rajput kingdoms, the Ahom Kingdom, and southern states reshape the balance of power.",
    keyChanges: ["Mughal Empire zenith under Aurangzeb", "Maratha Swarajya in the Deccan", "Ahom Kingdom & Rajputana autonomy"],
    focusRegionId: "IN-07-094",
    narrationText: "1700. The Mughal Empire stands at its widest territorial extent, contested by Maratha Swarajya in the Deccan, the Ahom Kingdom in Assam, and regional powers across India."
  },
  1800: {
    year: 1800,
    headline: "Maratha Confederacy, Sikh Empire & EIC Expansion (1800)",
    summary: "The Maratha Confederacy spanned western and central India, Maharaja Ranjit Singh unified the Sikh Empire, and the East India Company expanded after 1799.",
    keyChanges: ["Maratha Confederacy from Pune", "Sikh Empire rising under Ranjit Singh", "EIC expansion post-Fourth Anglo-Mysore War"],
    focusRegionId: "IN-27-521",
    narrationText: "1800. The Maratha Confederacy dominates central and western India as Ranjit Singh builds the Sikh Empire and the East India Company expands."
  },
  1857: {
    year: 1857,
    headline: "Company Rule & Princely India (1857)",
    summary: "On the eve of the 1857 Uprising, British India was governed through the Bengal, Bombay, and Madras Presidencies alongside hundreds of Princely States.",
    keyChanges: ["Three East India Company Presidencies", "Doctrine of Lapse annexations", "Princely States under Subsidiary Alliance"],
    focusRegionId: "IN-09-157",
    narrationText: "1857. British India is divided between the Bengal, Bombay, and Madras Presidencies and hundreds of Princely States on the eve of the Uprising."
  },
  1905: {
    year: 1905,
    headline: "British Raj, Partition of Bengal & Swadeshi Era (1905)",
    summary: "The 1905 Partition of Bengal sparked the nationwide Swadeshi movement across British Indian Provinces and Princely States.",
    keyChanges: ["Partition of Bengal (1905)", "Swadeshi & Boycott movement", "British Crown Paramountcy over Princely States"],
    focusRegionId: "IN-19-342",
    narrationText: "1905. The Partition of Bengal sparks the Swadeshi movement across British India."
  },
  1947: {
    year: 1947,
    headline: "Dominion of India & Princely Accessions",
    summary: "British Indian provinces and over 560 princely states begin integrating into the Dominion of India on August 15, 1947.",
    keyChanges: ["Provinces of British India", "Instrument of Accession for Princely States", "Standstill agreements in Hyderabad & J&K"],
    focusRegionId: "IN-07-094",
    narrationText: "August 1947. Following independence, British Indian provinces and over five hundred princely states begin integrating into the Dominion of India."
  },
  1950: {
    year: 1950,
    headline: "Republic of India Constitution (First Schedule, 1950)",
    summary: "On January 26, 1950, the First Schedule organized the Republic into 9 Part A states (former provinces), 8 Part B states (princely unions), 10 Part C states (Chief Commissioners' provinces), and 1 Part D territory (Andaman & Nicobar).",
    keyChanges: [
      "Part A (9): Assam, Bihar, Bombay, Madhya Pradesh, Madras, Orissa, Punjab, Uttar Pradesh, West Bengal",
      "Part B (8): Hyderabad, Jammu & Kashmir, Madhya Bharat, Mysore, PEPSU, Rajasthan, Saurashtra, Travancore-Cochin",
      "Part C (10) & Part D (1): Ajmer, Bhopal, Bilaspur, Coorg, Delhi, Himachal Pradesh, Kutch, Manipur, Tripura, Vindhya Pradesh; Part D: Andaman & Nicobar"
    ],
    focusRegionId: "IN-07-094",
    narrationText: "January 26, 1950. The Constitution of India establishes the Republic, organizing the union under the First Schedule into nine Part A states, eight Part B princely unions, ten Part C centrally administered states, and Andaman and Nicobar Islands as a Part D territory."
  },
  1953: {
    year: 1953,
    headline: "Andhra State — First Linguistic State",
    summary: "Andhra State is carved out of Madras State on October 1, 1953, sparking the nationwide linguistic reorganisation movement.",
    keyChanges: ["Telugu-speaking districts separated from Madras State", "Kurnool designated initial capital"],
    focusRegionId: "IN-28-552",
    narrationText: "October 1953. Andhra State is carved out of Madras State, becoming India's first linguistic state."
  },
  1954: {
    year: 1954,
    headline: "Pondicherry & Dadra Integration",
    summary: "French settlements transfer de facto to India on November 1, 1954, following the liberation of Dadra & Nagar Haveli in August 1954.",
    keyChanges: ["De facto transfer of Pondicherry, Karaikal, Yanam, Mahe", "Liberation of Dadra & Nagar Haveli"],
    focusRegionId: "IN-34-635",
    narrationText: "1954. Dadra and Nagar Haveli is liberated, and French settlements in Pondicherry transfer de facto to Indian administration."
  },
  1956: {
    year: 1956,
    headline: "States Reorganisation Act (Nov 1, 1956)",
    summary: "Part A, B, and C distinctions are abolished, redrawing India along linguistic lines into 14 States and 6 Union Territories.",
    keyChanges: ["14 States & 6 Union Territories created", "Kerala, enlarged Mysore, MP, Bombay, Rajasthan & Punjab formed", "Andhra merged with Telangana"],
    focusRegionId: "IN-29-572",
    narrationText: "November 1, 1956. The States Reorganisation Act abolishes Part A, B, and C classifications, creating 14 linguistic states and 6 Union Territories."
  },
  1960: {
    year: 1960,
    headline: "Bifurcation of Bombay State",
    summary: "On May 1, 1960, Bombay State is divided into Maharashtra (Marathi-speaking) and Gujarat (Gujarati-speaking).",
    keyChanges: ["Maharashtra created with Bombay (Mumbai) as capital", "Gujarat created as India's 15th State"],
    focusRegionId: "IN-27-519",
    narrationText: "May 1, 1960. Bombay State is bifurcated into Maharashtra and Gujarat."
  },
  1962: {
    year: 1962,
    headline: "Goa, Daman & Diu and De Jure Puducherry",
    summary: "Goa, Daman & Diu are liberated in Dec 1961 and constituted as a Union Territory, followed by de jure integration of Puducherry in 1962.",
    keyChanges: ["Goa, Daman & Diu integrated (UT)", "Dadra & Nagar Haveli becomes a UT", "Puducherry de jure transfer ratified"],
    focusRegionId: "IN-30-585",
    narrationText: "1961 to 1962. Goa, Daman, and Diu are liberated from Portuguese rule, and Puducherry's de jure integration is ratified."
  },
  1963: {
    year: 1963,
    headline: "Statehood of Nagaland",
    summary: "Nagaland is carved out of Assam on December 1, 1963 as India's 16th State.",
    keyChanges: ["Naga Hills & Tuensang area form Nagaland"],
    focusRegionId: "IN-13-261",
    narrationText: "December 1, 1963. Nagaland is carved out of Assam to become India's sixteenth state."
  },
  1966: {
    year: 1966,
    headline: "Punjab Reorganisation Act",
    summary: "Haryana is carved out of Punjab as a new state, Chandigarh becomes a Union Territory and joint capital, and hill districts join Himachal Pradesh.",
    keyChanges: ["Haryana becomes 17th State", "Chandigarh constituted as Union Territory", "Kangra & Shimla hills transferred to Himachal"],
    focusRegionId: "IN-06-071",
    narrationText: "November 1966. The Punjab Reorganisation Act creates Haryana as a state and Chandigarh as a Union Territory."
  },
  1971: {
    year: 1971,
    headline: "Himachal Pradesh Attains Statehood",
    summary: "Himachal Pradesh is upgraded from a Union Territory to India's 18th State on January 25, 1971.",
    keyChanges: ["Himachal Pradesh promoted from UT to full Statehood"],
    focusRegionId: "IN-02-033",
    narrationText: "January 1971. Himachal Pradesh is upgraded from a Union Territory to India's eighteenth state."
  },
  1972: {
    year: 1972,
    headline: "North-Eastern Areas Reorganisation",
    summary: "Manipur, Tripura, and Meghalaya attain full Statehood, while Mizoram and Arunachal Pradesh (formerly NEFA) become Union Territories.",
    keyChanges: ["Manipur, Tripura & Meghalaya become States", "Mizoram & Arunachal Pradesh become UTs"],
    focusRegionId: "IN-17-298",
    narrationText: "January 1972. Manipur, Tripura, and Meghalaya attain statehood, while Mizoram and Arunachal Pradesh become Union Territories."
  },
  1975: {
    year: 1975,
    headline: "Sikkim Becomes the 22nd State",
    summary: "Following a referendum and the 36th Constitutional Amendment, Sikkim joins the Indian Union as the 22nd State on May 16, 1975.",
    keyChanges: ["Protectorate status ends", "Sikkim integrated as 22nd State"],
    focusRegionId: "IN-11-241",
    narrationText: "May 1975. Sikkim joins the Indian Union as the twenty-second state."
  },
  1987: {
    year: 1987,
    headline: "Goa, Mizoram & Arunachal Statehood",
    summary: "Mizoram, Arunachal Pradesh, and Goa are elevated to full Statehood, while Daman & Diu remains a separate Union Territory.",
    keyChanges: ["Mizoram & Arunachal Pradesh become States (Feb 1987)", "Goa becomes 25th State (May 1987)", "Daman & Diu continues as UT"],
    focusRegionId: "IN-30-585",
    narrationText: "1987. Mizoram, Arunachal Pradesh, and Goa are elevated to full statehood, while Daman and Diu remains a Union Territory."
  },
  2000: {
    year: 2000,
    headline: "Three New States in November 2000",
    summary: "Chhattisgarh (from MP), Uttarakhand (from UP), and Jharkhand (from Bihar) are created within 15 days in November 2000.",
    keyChanges: ["Chhattisgarh formed (Nov 1)", "Uttarakhand / Uttaranchal formed (Nov 9)", "Jharkhand formed (Nov 15)"],
    focusRegionId: "IN-22-412",
    narrationText: "November 2000. Three new states are created: Chhattisgarh from Madhya Pradesh, Uttarakhand from Uttar Pradesh, and Jharkhand from Bihar."
  },
  2014: {
    year: 2014,
    headline: "Formation of Telangana",
    summary: "Telangana is carved out of Andhra Pradesh on June 2, 2014 as India's 29th State.",
    keyChanges: ["10 Telangana districts form new state", "Hyderabad serves as shared capital for 10 years"],
    focusRegionId: "IN-28-536",
    narrationText: "June 2, 2014. Telangana is carved out of Andhra Pradesh as India's twenty-ninth state."
  },
  2020: {
    year: 2020,
    headline: "J&K, Ladakh & UT Merger (2019–2020)",
    summary: "Jammu & Kashmir is reorganised into two Union Territories (J&K and Ladakh), and Dadra & Nagar Haveli merges with Daman & Diu.",
    keyChanges: ["UT of Jammu & Kashmir and UT of Ladakh formed (Oct 2019)", "DNH & Daman and Diu merged into 1 UT (Jan 2020)"],
    focusRegionId: "IN-01-003",
    narrationText: "2019 to 2020. Jammu and Kashmir is reorganised into the Union Territories of Jammu and Kashmir and Ladakh, and Dadra and Nagar Haveli merges with Daman and Diu."
  },
  2026: {
    year: 2026,
    headline: "Republic of India — 28 States & 8 UTs",
    summary: "India's current constitutional structure comprises 28 States and 8 Union Territories across 641 mapped districts.",
    keyChanges: ["28 States", "8 Union Territories", "Full pan-India district coverage"],
    focusRegionId: "IN-07-094",
    narrationText: "2026. India today comprises 28 States and 8 Union Territories across the Republic."
  }
};

export interface CompanionLedgerItem {
  name: string;
  scope: string;
  note: string;
}

export const COMPANION_LEDGERS: Record<string, { title: string; items: CompanionLedgerItem[] }> = {
  "polities-1947": {
    title: "Unmerged Enclaves & Key Princely Accessions (1947)",
    items: [
      { name: "Hyderabad State", scope: "Deccan", note: "Standstill Agreement (Nov 1947); integrated Sept 1948" },
      { name: "Junagadh & Mangrol", scope: "Saurashtra", note: "Integrated Feb 1948 following plebiscite" },
      { name: "Travancore & Cochin", scope: "Malabar Coast", note: "Acceded 1947; merged into Travancore-Cochin (1949)" },
      { name: "French India (Pondicherry, Karaikal, Yanam, Mahe, Chandernagore)", scope: "Coastal Enclaves", note: "French administration until 1950–1954" },
      { name: "Portuguese India (Goa, Daman, Diu, Dadra & Nagar Haveli)", scope: "Western Enclaves", note: "Portuguese administration until 1954–1961" }
    ]
  },
  rivers: {
    title: "Trans-Regional River Corridors & Paleochannels",
    items: [
      { name: "Ganga-Padma-Meghna System", scope: "2,525 km · 11 States", note: "Uttarkashi to Bay of Bengal delta" },
      { name: "Brahmaputra (Siang-Jamuna)", scope: "2,900 km · Arunachal & Assam", note: "Braided valley across upper & lower Assam" },
      { name: "Godavari (Dakshin Ganga)", scope: "1,465 km · MH, TS, AP", note: "Trimbakeshwar to Konaseema delta" },
      { name: "Ghaggar-Hakra Paleochannel", scope: "HR, PB, RJ", note: "Seasonal Himalayan piedmont drainage" }
    ]
  },
  landmarks: {
    title: "Multi-State UNESCO & Heritage Circuits",
    items: [
      { name: "Hill Forts of Rajasthan (6 Forts)", scope: "Chittorgarh, Kumbhalgarh, Ranthambore, Gagron, Amer, Jaisalmer", note: "Serial UNESCO inscription (2013)" },
      { name: "Great Living Chola Temples", scope: "Thanjavur, Gangaikonda Cholapuram, Darasuram", note: "11th–12th century Chola architecture" },
      { name: "Mountain Railways of India", scope: "Darjeeling, Nilgiris, Kalka–Shimla", note: "Serial UNESCO narrow-gauge heritage" },
      { name: "Maratha Military Landscapes", scope: "Maharashtra & Tamil Nadu (Gingee)", note: "12-fort network across Sahyadri & Konkan" }
    ]
  }
};
