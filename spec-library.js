/* RHYTHM specification library — 36 ready-made specs from a 55-item hotel signage BOQ.
   Each item: sign type name, full Arabic/English spec text, and spec attributes
   (material / thickness / finish / lighting / fixing) used by the spec builder.
   No sizes; the surveyor enters the size. Client/project names are removed. */
window.RHYTHM_SPEC_LIB = {
  version: '2.1.0',
  families: {
    "letters": {
      "ar": "حروف ولوحات مضيئة",
      "en": "Channel letters & illuminated panels"
    },
    "roomnum": {
      "ar": "أرقام غرف وأدوار",
      "en": "Room & floor numbers"
    },
    "logo": {
      "ar": "لوجو داخلي",
      "en": "Indoor logo"
    },
    "stand": {
      "ar": "ستاندات على الوجهين",
      "en": "Double-sided stands"
    },
    "lounge": {
      "ar": "لافتات صالة واستقبال",
      "en": "Lounge & reception signs"
    },
    "sticker": {
      "ar": "لافتات لاصقة (ستيكر)",
      "en": "Adhesive / sticker signs"
    },
    "building": {
      "ar": "لافتة رقم مبنى",
      "en": "Building number sign"
    }
  },
  sections: [
  {
    "id": "S1",
    "name": {
      "ar": "أ. لافتات الغرف والمداخل",
      "en": "Room & Entrance Signs"
    }
  },
  {
    "id": "S2",
    "name": {
      "ar": "ب. لافتات المطاعم والمنافذ",
      "en": "Restaurant & Outlet Signs"
    }
  },
  {
    "id": "S3",
    "name": {
      "ar": "ج. لافتات الصالة والاستقبال",
      "en": "Lounge & Reception Signs"
    }
  },
  {
    "id": "S4",
    "name": {
      "ar": "د. الستاندات الخارجية",
      "en": "Outdoor Stands"
    }
  },
  {
    "id": "S5",
    "name": {
      "ar": "هـ. لافتات دورات المياه والإرشاد الداخلي",
      "en": "Toilet & Indoor Wayfinding Signs"
    }
  },
  {
    "id": "S6",
    "name": {
      "ar": "و. ستاندات إرشادية وأرقام المباني ولافتات إدارية وسلامة",
      "en": "Directional Stands, Building Numbers & Safety Signs"
    }
  }
],
  values: {
  "mat": [
    "معدن مبثوق",
    "حروف معدنية",
    "ستانلس ستيل 304",
    "ألومنيوم",
    "ستانلس ستيل 304 (ذهبي)",
    "أكريليك",
    "هيكل حديد",
    "ستانلس ستيل 304 (مصنفر)",
    "غير محدد"
  ],
  "thk": [
    "1.25 مم",
    "1 مم",
    "2 مم",
    "6 مم",
    "8 مم",
    "غير محدد"
  ],
  "fin": [
    "دوكو RAL 7008",
    "دوكو RAL 2965",
    "بوليستر إلكتروستاتيك أبيض",
    "شفاف",
    "بوليستر إلكتروستاتيك أزرق",
    "مصنفر",
    "غير محدد"
  ],
  "lit": [
    "LED داخلي 12V",
    "بدون إضاءة",
    "LED 12V",
    "LED جانبي 12V",
    "LED للوجه 12V",
    "LED خلفي 12V"
  ],
  "ins": [
    "لاصق على الحائط",
    "مسامير تثبيت",
    "برواز بوستر ألومنيوم",
    "لاصق على الباب",
    "إطار RHS على قواعد",
    "غير محدد"
  ]
},
  items: [
  {
    "id": "S01",
    "fam": "roomnum",
    "head": {
      "ar": "لافتة رقم غرفة",
      "en": "Illuminated Room Number Sign"
    },

    "body": {"ar":["الوجه الخلفي من معدن مبثوق بسماكة 1.25 مم وعمق 2 سم على الجوانب."],"en":["The back face is made of extruded metal, 1.25 mm thick, and 2 cm depth on the sides."]},
    "src": [
      "1"
    ],
    "name": {
      "en": "Illuminated Room Number Sign",
      "ar": "لافتة رقم غرفة مضيئة"
    },
    "spec": {
      "en": [
        "The front face is made of extruded metal, 1.25 mm thick, and 2.5 cm depth on the sides.",
        "The room number is laser-engraved on the front face and fixed on the back with 3mm-thick white acrylic.",
        "The back face is made of extruded metal, 1.25 mm thick, and 2 cm depth on the sides.",
        "The background is painted with high quality Duco paint in RAL 7008.",
        "The motif (Pattern) is painted with high quality Duco paint in RAL 8028.",
        "Internal Lighting (Warm White Led Light High Power 12V).",
        "Slim Power Supply Waterproof 12V."
      ],
      "ar": [
        "الوجه الأمامي من معدن مبثوق بسماكة 1.25 مم وعمق 2.5 سم على الجوانب.",
        "رقم الغرفة محفور بالليزر على الوجه الأمامي ومثبت من الخلف بأكريليك أبيض بسماكة 3 مم.",
        "الوجه الخلفي من معدن مبثوق بسماكة 1.25 مم وعمق 2 سم على الجوانب.",
        "الخلفية مدهونة بدهان دوكو عالي الجودة بلون RAL 7008.",
        "الموتيف (الزخرفة) مدهون بدهان دوكو عالي الجودة بلون RAL 8028.",
        "إضاءة داخلية (LED أبيض دافئ عالي القدرة 12V).",
        "مصدر طاقة رفيع مقاوم للماء 12V."
      ]
    },
    "attrs": {
      "mat": "معدن مبثوق",
      "thk": "1.25 مم",
      "fin": "دوكو RAL 7008",
      "lit": "LED داخلي 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S02",
    "fam": "roomnum",
    "head": {
      "ar": "لافتة رقم غرفة",
      "en": "Non-illuminated Connecting Room Number Sign"
    },
    "sec": "S1",
    "src": [
      "2"
    ],
    "name": {
      "en": "Non-illuminated Connecting Room Number Sign",
      "ar": "لافتة رقم غرفة متصلة غير مضيئة"
    },
    "spec": {
      "en": [
        "High-quality digital printing as per global signage guidelines.",
        "Signage fix with the appropriate adhesive on the wall."
      ],
      "ar": [
        "طباعة ديجيتال عالية الجودة وفق إرشادات اللافتات العالمية.",
        "تثبيت اللافتة بلاصق مناسب على الحائط."
      ]
    },
    "attrs": {
      "mat": "غير محدد",
      "thk": "غير محدد",
      "fin": "غير محدد",
      "lit": "بدون إضاءة",
      "ins": "لاصق على الحائط"
    }
  },
  {
    "id": "S03",
    "fam": "letters",
    "head": {
      "ar": "لافتة مدخل رئيسي وجانبي",
      "en": "Main & Side Entrance Sign"
    },

    "body": {"ar":["الوجه الخلفي من أكريليك أبيض بسماكة 3 مم وعمق 6 سم على الجوانب."],"en":["The back face is made of white acrylic 3 mm thick, and 6 cm depth on the sides."]},
    "src": [
      "3"
    ],
    "name": {
      "en": "Main & Side Entrance Sign — Metal Channel Letters",
      "ar": "لافتة مدخل رئيسي وجانبي — حروف معدنية مجوّفة"
    },
    "spec": {
      "en": [
        "The front face is made of metal channel letters, 1.25 mm thick, and 3cm depth on the sides.",
        "The back face is made of white acrylic 3 mm thick, and 6 cm depth on the sides.",
        "The front face is painted with high quality Duco paint in RAL 2965.",
        "High quality polyester electrostatic paint in white color from inside.",
        "Lighting (Warm White Shadow Led Light Samsung 12V).",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles.",
        "All power supply is waterproof to be placed inside electrical panels (IP67) and all cables are placed inside a thermal flex cable."
      ],
      "ar": [
        "الوجه الأمامي من حروف معدنية مجوّفة بسماكة 1.25 مم وعمق 3 سم على الجوانب.",
        "الوجه الخلفي من أكريليك أبيض بسماكة 3 مم وعمق 6 سم على الجوانب.",
        "الوجه الأمامي مدهون بدهان دوكو عالي الجودة بلون RAL 2965.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأبيض من الداخل.",
        "إضاءة (LED أبيض دافئ Shadow سامسونج 12V).",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية.",
        "جميع مصادر الطاقة مقاومة للماء ومثبتة داخل لوحات كهربائية (IP67)، وجميع الكابلات داخل كابل فليكس حراري."
      ]
    },
    "attrs": {
      "mat": "حروف معدنية",
      "thk": "1.25 مم",
      "fin": "دوكو RAL 2965",
      "lit": "LED 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S04",
    "fam": "logo",
    "head": {
      "ar": "لوجو داخلي",
      "en": "Internal Logo Sign"
    },

    "body": {"ar":["الوجه الخلفي من خشب (MDF) بسماكة 15 مم."],"en":["The back face is made of wood (MDF) 15 mm thick."]},
    "src": [
      "4"
    ],
    "name": {
      "en": "Internal Logo Sign",
      "ar": "لوجو داخلي"
    },
    "spec": {
      "en": [
        "The front face is made of stainless steel (304) 1 mm thick, and 3 cm depth on the sides.",
        "The back face is made of wood (MDF) 15 mm thick."
      ],
      "ar": [
        "الوجه الأمامي من استانلس ستيل (304) بسماكة 1 مم وعمق 3 سم على الجوانب.",
        "الوجه الخلفي من خشب (MDF) بسماكة 15 مم."
      ]
    },
    "attrs": {
      "mat": "ستانلس ستيل 304",
      "thk": "1 مم",
      "fin": "غير محدد",
      "lit": "بدون إضاءة",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S05",
    "fam": "letters",
    "head": {
      "ar": "لافتة كلوب هاوس",
      "en": "Clubhouse Sign"
    },

    "body": {"ar":["الوجه الخلفي من أكريليك أبيض بسماكة 3 مم وعمق 7 سم على الجوانب."],"en":["The back face is made of white acrylic 3 mm thick, and 7 cm depth on the sides."]},
    "src": [
      "5"
    ],
    "name": {
      "en": "Clubhouse Sign — Aluminium Channel Letters",
      "ar": "لافتة كلوب هاوس — حروف ألومنيوم مجوّفة"
    },
    "spec": {
      "en": [
        "The front face is made of aluminum channel letters, 2 mm thick, and 4 cm depth on the sides.",
        "The back face is made of white acrylic 3 mm thick, and 7 cm depth on the sides.",
        "High quality polyester electrostatic paint in brand logo color.",
        "Lighting (Warm White Shadow Led Light High Power 12V).",
        "Power supply is waterproof (IP67) 12V.",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles."
      ],
      "ar": [
        "الوجه الأمامي من حروف ألومنيوم مجوّفة بسماكة 2 مم وعمق 4 سم على الجوانب.",
        "الوجه الخلفي من أكريليك أبيض بسماكة 3 مم وعمق 7 سم على الجوانب.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة بلون لوجو العلامة.",
        "إضاءة (LED أبيض دافئ Shadow عالي القدرة 12V).",
        "مصدر الطاقة مقاوم للماء (IP67) 12V.",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية."
      ]
    },
    "attrs": {
      "mat": "ألومنيوم",
      "thk": "2 مم",
      "fin": "بوليستر إلكتروستاتيك أبيض",
      "lit": "LED 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S06",
    "fam": "letters",
    "head": {
      "ar": "لافتة كلوب هاوس",
      "en": "Clubhouse Sign"
    },

    "body": {"ar":["خلفية اللافتة من ألومنيوم بسماكة 2 مم وعمق 10 سم على الجوانب.","الوجه الخلفي من أكريليك صلب شبه شفاف بسماكة 10 مم."],"en":["The sign background is made of aluminum, 2 mm thick, and 10 cm depth on the sides.","The back face is made of semi-transparent solid acrylic 10 mm thick."]},
    "src": [
      "6"
    ],
    "name": {
      "en": "Clubhouse Sign — Aluminium Background",
      "ar": "لافتة كلوب هاوس — خلفية ألومنيوم وإضاءة جانبية"
    },
    "spec": {
      "en": [
        "The sign background is made of aluminum, 2 mm thick, and 10 cm depth on the sides.",
        "The front face is made of metal channel letters, 1.25 mm thick, and 3cm depth on the sides.",
        "High quality polyester electrostatic paint in brand logo color.",
        "The back face is made of semi-transparent solid acrylic 10 mm thick.",
        "Side lighting (warm white led light high power 12V).",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles.",
        "Power supply is waterproof (IP67) 12V."
      ],
      "ar": [
        "خلفية اللافتة من ألومنيوم بسماكة 2 مم وعمق 10 سم على الجوانب.",
        "الوجه الأمامي من حروف معدنية مجوّفة بسماكة 1.25 مم وعمق 3 سم على الجوانب.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة بلون لوجو العلامة.",
        "الوجه الخلفي من أكريليك صلب شبه شفاف بسماكة 10 مم.",
        "إضاءة جانبية (LED أبيض دافئ عالي القدرة 12V).",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية.",
        "مصدر الطاقة مقاوم للماء (IP67) 12V."
      ]
    },
    "attrs": {
      "mat": "ألومنيوم",
      "thk": "2 مم",
      "fin": "بوليستر إلكتروستاتيك أبيض",
      "lit": "LED جانبي 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S07",
    "fam": "letters",
    "head": {
      "ar": "لافتة مطعم",
      "en": "Restaurant Sign"
    },

    "body": {"ar":["خلفية اللافتة من ألومنيوم بسماكة 2 مم وعمق 10 سم على الجوانب.","الوجه الخلفي من خشب (MDF) بسماكة 15 مم."],"en":["The sign background is made of aluminum, 2 mm thick, and 10 cm depth on the sides.","The back face is made of wood (MDF) 15 mm thick."]},
    "src": [
      "7"
    ],
    "name": {
      "en": "Restaurant Sign — Acrylic Channel Letters, Face & Side Lit",
      "ar": "لافتة مطعم — حروف أكريليك مضيئة من الوجه والجانب"
    },
    "spec": {
      "en": [
        "The sign background is made of aluminum, 2 mm thick, and 10 cm depth on the sides.",
        "The front face of the sign is made of white acrylic channel letters, 3 mm thick, and 6 cm depth on the sides.",
        "The back face is made of wood (MDF) 15 mm thick.",
        "High quality polyester electrostatic paint in red color from outside.",
        "High quality polyester electrostatic paint in white color from inside.",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles.",
        "Power supply is waterproof (IP67) 12V.",
        "Illuminated face and side lighting (white led light high power 12V)."
      ],
      "ar": [
        "خلفية اللافتة من ألومنيوم بسماكة 2 مم وعمق 10 سم على الجوانب.",
        "الوجه الأمامي من حروف أكريليك أبيض مجوّفة بسماكة 3 مم وعمق 6 سم على الجوانب.",
        "الوجه الخلفي من خشب (MDF) بسماكة 15 مم.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأحمر من الخارج.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأبيض من الداخل.",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية.",
        "مصدر الطاقة مقاوم للماء (IP67) 12V.",
        "إضاءة للوجه والجوانب (LED أبيض عالي القدرة 12V)."
      ]
    },
    "attrs": {
      "mat": "أكريليك",
      "thk": "3 مم",
      "fin": "بوليستر إلكتروستاتيك أبيض",
      "lit": "LED للوجه 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S08",
    "fam": "letters",
    "head": {
      "ar": "لافتة مطعم",
      "en": "Restaurant Sign"
    },

    "body": {"ar":["خلفية اللافتة من ألومنيوم بسماكة 2 مم وعمق 10 سم على الجوانب.","الوجه الخلفي من خشب (MDF) بسماكة 15 مم."],"en":["The sign background is made of aluminum, 2 mm thick, and 10 cm depth on the sides.","The back face is made of wood (MDF) 15 mm thick."]},
    "src": [
      "8"
    ],
    "name": {
      "en": "Restaurant Sign — Acrylic Face on Aluminium",
      "ar": "لافتة مطعم — وجه أكريليك على خلفية ألومنيوم"
    },
    "spec": {
      "en": [
        "The sign background is made of aluminum, 2 mm thick, and 10 cm depth on the sides.",
        "The front face is made of acrylic 3 mm thick, and 3 cm and 4 cm depth on the sides.",
        "The back face is made of wood (MDF) 15 mm thick.",
        "High quality polyester electrostatic paint in orange color from outside.",
        "High quality polyester electrostatic paint in white color from inside.",
        "Illuminated face lighting (White Led Light High Power 12V).",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles.",
        "Power supply is waterproof (IP67) 12V."
      ],
      "ar": [
        "خلفية اللافتة من ألومنيوم بسماكة 2 مم وعمق 10 سم على الجوانب.",
        "الوجه الأمامي من أكريليك بسماكة 3 مم وعمق 3 سم و4 سم على الجوانب.",
        "الوجه الخلفي من خشب (MDF) بسماكة 15 مم.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون البرتقالي من الخارج.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأبيض من الداخل.",
        "إضاءة للوجه (LED أبيض عالي القدرة 12V).",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية.",
        "مصدر الطاقة مقاوم للماء (IP67) 12V."
      ]
    },
    "attrs": {
      "mat": "ألومنيوم",
      "thk": "2 مم",
      "fin": "بوليستر إلكتروستاتيك أبيض",
      "lit": "LED للوجه 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S09",
    "fam": "letters",
    "head": {
      "ar": "لافتة مطعم",
      "en": "Restaurant Sign"
    },

    "body": {"ar":["الوجه الخلفي من معدن بسماكة 1.25 مم وعمق 3 سم على الجوانب."],"en":["The back face is made of metal 1.25 mm thick, and 3 cm depth on sides."]},
    "src": [
      "9"
    ],
    "name": {
      "en": "Restaurant Sign — Outlined Metal Letters",
      "ar": "لافتة مطعم — حروف معدنية مفرّغة"
    },
    "spec": {
      "en": [
        "The front face is made of outlined metal letters, 1.25 mm thick, and 7 cm depth on the sides with black & white acrylic 3 mm thick fixed on the back.",
        "The back face is made of metal 1.25 mm thick, and 3 cm depth on sides.",
        "High quality polyester electrostatic paint in black color from outside.",
        "High quality polyester electrostatic paint in white color from inside.",
        "Lighting (White Led Light Samsung High Power 12V).",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles.",
        "Power supply is waterproof (IP67) 12V."
      ],
      "ar": [
        "الوجه الأمامي من حروف معدنية مفرّغة بسماكة 1.25 مم وعمق 7 سم على الجوانب مع أكريليك أسود وأبيض بسماكة 3 مم مثبت من الخلف.",
        "الوجه الخلفي من معدن بسماكة 1.25 مم وعمق 3 سم على الجوانب.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأسود من الخارج.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأبيض من الداخل.",
        "إضاءة (LED أبيض سامسونج عالي القدرة 12V).",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية.",
        "مصدر الطاقة مقاوم للماء (IP67) 12V."
      ]
    },
    "attrs": {
      "mat": "حروف معدنية",
      "thk": "1.25 مم",
      "fin": "بوليستر إلكتروستاتيك أبيض",
      "lit": "LED 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S10",
    "fam": "letters",
    "head": {
      "ar": "لافتة مطعم ستيك",
      "en": "Steak Restaurant Sign"
    },

    "body": {"ar":["الوجه الخلفي من أكريليك أبيض بسماكة 3 مم وعمق 6 سم على الجوانب.","الوجه الخلفي من خشب (MDF) بسماكة 15 مم."],"en":["The back face is made of white acrylic 3 mm thick, and 6 cm depth on the sides.","The back face is made of wood (MDF) 15 mm thick."]},
    "src": [
      "10"
    ],
    "name": {
      "en": "Steak Restaurant Sign — Letters + Acrylic Logo",
      "ar": "لافتة مطعم ستيك — حروف ألومنيوم ولوجو أكريليك"
    },
    "spec": {
      "en": [
        "The front face of (Restaurant name) is made of aluminum channel letters, 2 mm thick, and 3 cm depth on the sides.",
        "The back face is made of white acrylic 3 mm thick, and 6 cm depth on the sides.",
        "The front face of (Restaurant type) is made of aluminum channel letters, 2 mm thick, and 3cm depth on the sides.",
        "The front face of (Logo) is made of red acrylic channel letters, 3 mm thick, and 5 cm depth on the sides.",
        "The back face is made of wood (MDF) 15 mm thick.",
        "High quality polyester electrostatic paint in black matt & red color from outside.",
        "High quality polyester electrostatic paint in white color from inside.",
        "Side lighting (white led light Samsung high power 12V).",
        "Power supply is waterproof (IP67) 12V.",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles."
      ],
      "ar": [
        "الوجه الأمامي لكلمة (اسم المطعم) من حروف ألومنيوم مجوّفة بسماكة 2 مم وعمق 3 سم على الجوانب.",
        "الوجه الخلفي من أكريليك أبيض بسماكة 3 مم وعمق 6 سم على الجوانب.",
        "الوجه الأمامي لكلمة (نوع المطعم) من حروف ألومنيوم مجوّفة بسماكة 2 مم وعمق 3 سم على الجوانب.",
        "الوجه الأمامي للوجو من حروف أكريليك أحمر مجوّفة بسماكة 3 مم وعمق 5 سم على الجوانب.",
        "الوجه الخلفي من خشب (MDF) بسماكة 15 مم.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأسود المطفي والأحمر من الخارج.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأبيض من الداخل.",
        "إضاءة جانبية (LED أبيض سامسونج عالي القدرة 12V).",
        "مصدر الطاقة مقاوم للماء (IP67) 12V.",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية."
      ]
    },
    "attrs": {
      "mat": "ألومنيوم",
      "thk": "2 مم",
      "fin": "بوليستر إلكتروستاتيك أبيض",
      "lit": "LED جانبي 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S11",
    "fam": "letters",
    "head": {
      "ar": "لافتة مدخل مطعم رئيسي",
      "en": "Restaurant Main Entrance Sign"
    },

    "body": {"ar":["الوجه الخلفي من معدن بسماكة 1.25 مم وعمق 3 سم على الجوانب."],"en":["The back face is made of metal 1.25 mm thick, and 3 cm depth on sides."]},
    "src": [
      "11"
    ],
    "name": {
      "en": "Restaurant Main Entrance Sign — Metal Channel Letters",
      "ar": "لافتة مدخل مطعم رئيسي — حروف معدنية"
    },
    "spec": {
      "en": [
        "The front face is made of metal channel letters, 1.25 mm thick, and 7 cm depth on the sides with black & white acrylic 3 mm thick fixed on the back.",
        "The back face is made of metal 1.25 mm thick, and 3 cm depth on sides.",
        "High quality polyester electrostatic paint in black color from outside.",
        "High quality polyester electrostatic paint in white color from inside.",
        "Side lighting (white led light Samsung high power 12V).",
        "Power supply is waterproof (IP67) 12V.",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles."
      ],
      "ar": [
        "الوجه الأمامي من حروف معدنية مجوّفة بسماكة 1.25 مم وعمق 7 سم على الجوانب مع أكريليك أسود وأبيض بسماكة 3 مم مثبت من الخلف.",
        "الوجه الخلفي من معدن بسماكة 1.25 مم وعمق 3 سم على الجوانب.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأسود من الخارج.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأبيض من الداخل.",
        "إضاءة جانبية (LED أبيض سامسونج عالي القدرة 12V).",
        "مصدر الطاقة مقاوم للماء (IP67) 12V.",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية."
      ]
    },
    "attrs": {
      "mat": "حروف معدنية",
      "thk": "1.25 مم",
      "fin": "بوليستر إلكتروستاتيك أبيض",
      "lit": "LED جانبي 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S12",
    "fam": "letters",
    "head": {
      "ar": "لافتة مدخل مطعم جانبي",
      "en": "Restaurant Side Entrance Sign"
    },

    "body": {"ar":["الوجه الخلفي من أكريليك أبيض بسماكة 3 مم وعمق 6 سم على الجوانب."],"en":["The back face is made of white acrylic 3 mm thick, and 6 cm depth on the sides."]},
    "src": [
      "12"
    ],
    "name": {
      "en": "Restaurant Side Entrance Sign — Aluminium Channel Letters",
      "ar": "لافتة مدخل مطعم جانبي — حروف ألومنيوم"
    },
    "spec": {
      "en": [
        "The front face is made of aluminum channel letters, 2 mm thick, and 3 cm depth on the sides.",
        "The back face is made of white acrylic 3 mm thick, and 6 cm depth on the sides.",
        "High quality polyester electrostatic paint in black color from outside.",
        "High quality polyester electrostatic paint in white color from inside.",
        "Side lighting (white led light Samsung high power 12V).",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles.",
        "All power supply is waterproof to be placed inside electrical panels (IP67) and all cables are placed inside a thermal flex cable."
      ],
      "ar": [
        "الوجه الأمامي من حروف ألومنيوم مجوّفة بسماكة 2 مم وعمق 3 سم على الجوانب.",
        "الوجه الخلفي من أكريليك أبيض بسماكة 3 مم وعمق 6 سم على الجوانب.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأسود من الخارج.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأبيض من الداخل.",
        "إضاءة جانبية (LED أبيض سامسونج عالي القدرة 12V).",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية.",
        "جميع مصادر الطاقة مقاومة للماء ومثبتة داخل لوحات كهربائية (IP67)، وجميع الكابلات داخل كابل فليكس حراري."
      ]
    },
    "attrs": {
      "mat": "ألومنيوم",
      "thk": "2 مم",
      "fin": "بوليستر إلكتروستاتيك أبيض",
      "lit": "LED جانبي 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S13",
    "fam": "letters",
    "head": {
      "ar": "لافتة مطعم خارجية",
      "en": "Outdoor Restaurant Sign"
    },

    "body": {"ar":["الوجه الخلفي من أكريليك أبيض بسماكة 3 مم وعمق 6 سم على الجوانب."],"en":["The back face is made of white acrylic 3 mm thick, and 6 cm depth on the sides."]},
    "src": [
      "13"
    ],
    "name": {
      "en": "Outdoor Restaurant Sign — Golden Stainless Letters",
      "ar": "لافتة مطعم خارجية — حروف استانلس ذهبي"
    },
    "spec": {
      "en": [
        "The front face is made of golden stainless steel (304) channel letters, 1.25 mm thick, and 3 cm depth on the sides.",
        "The back face is made of white acrylic 3 mm thick, and 6 cm depth on the sides.",
        "Lighting (Warm White Shadow Led Light High Power 12V).",
        "Power supply is waterproof (IP67) 12V.",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles."
      ],
      "ar": [
        "الوجه الأمامي من حروف استانلس ستيل ذهبي (304) مجوّفة بسماكة 1.25 مم وعمق 3 سم على الجوانب.",
        "الوجه الخلفي من أكريليك أبيض بسماكة 3 مم وعمق 6 سم على الجوانب.",
        "إضاءة (LED أبيض دافئ Shadow عالي القدرة 12V).",
        "مصدر الطاقة مقاوم للماء (IP67) 12V.",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية."
      ]
    },
    "attrs": {
      "mat": "ستانلس ستيل 304 (ذهبي)",
      "thk": "1.25 مم",
      "fin": "غير محدد",
      "lit": "LED 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S14",
    "fam": "letters",
    "head": {
      "ar": "لافتة مطعم داخلية",
      "en": "Indoor Restaurant Sign"
    },

    "body": {"ar":["الوجه الخلفي من أكريليك شفاف صلب بسماكة 8 مم."],"en":["The back face is made of solid clear acrylic 8 mm thick."]},
    "src": [
      "14",
      "15"
    ],
    "name": {
      "en": "Indoor Restaurant Sign — Golden Stainless on Clear Acrylic",
      "ar": "لافتة مطعم داخلية — استانلس ذهبي على أكريليك شفاف"
    },
    "spec": {
      "en": [
        "The front face is made of golden stainless steel (304) channel letters, 1 mm thick, and 2 cm depth on the sides.",
        "The back face is made of solid clear acrylic 8 mm thick."
      ],
      "ar": [
        "الوجه الأمامي من حروف استانلس ستيل ذهبي (304) مجوّفة بسماكة 1 مم وعمق 2 سم على الجوانب.",
        "الوجه الخلفي من أكريليك شفاف صلب بسماكة 8 مم."
      ]
    },
    "attrs": {
      "mat": "ستانلس ستيل 304 (ذهبي)",
      "thk": "1 مم",
      "fin": "شفاف",
      "lit": "بدون إضاءة",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S15",
    "fam": "letters",
    "head": {
      "ar": "لافتة مطعم",
      "en": "Restaurant Sign"
    },

    "body": {"ar":["خلفية اللافتة من أكريليك أبيض بسماكة 6 مم وعمق 10 سم على الجوانب.","الوجه الخلفي من خشب (MDF) بسماكة 15 مم.","إضاءة خلفية (LED أبيض سامسونج 12V)."],"en":["The sign background is made of white acrylic, 6 mm thick, and 10 cm depth on the sides.","The back face is made of wood (MDF) 15 mm thick."]},
    "src": [
      "16"
    ],
    "name": {
      "en": "Restaurant Sign — Black Acrylic Letters, Backlit",
      "ar": "لافتة مطعم — حروف أكريليك أسود بإضاءة خلفية"
    },
    "spec": {
      "en": [
        "The sign background is made of white acrylic, 6 mm thick, and 10 cm depth on the sides.",
        "The front face of (Restaurant name) is made of black acrylic channel letters, 3 mm thick, and 5 cm depth on the sides.",
        "The back face is made of wood (MDF) 15 mm thick.",
        "Lighting (White Led back Samsung Light 12V).",
        "Power supply is waterproof (IP67) 12V.",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles."
      ],
      "ar": [
        "خلفية اللافتة من أكريليك أبيض بسماكة 6 مم وعمق 10 سم على الجوانب.",
        "الوجه الأمامي لكلمة (اسم المطعم) من حروف أكريليك أسود مجوّفة بسماكة 3 مم وعمق 5 سم على الجوانب.",
        "الوجه الخلفي من خشب (MDF) بسماكة 15 مم.",
        "إضاءة خلفية (LED أبيض سامسونج 12V).",
        "مصدر الطاقة مقاوم للماء (IP67) 12V.",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية."
      ]
    },
    "attrs": {
      "mat": "أكريليك",
      "thk": "6 مم",
      "fin": "غير محدد",
      "lit": "LED خلفي 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S16",
    "fam": "letters",
    "head": {
      "ar": "لافتة مطعم",
      "en": "Restaurant Sign"
    },

    "body": {"ar":["الوجه الخلفي لكلمة (اسم المطعم) من أكريليك أبيض بسماكة 3 مم وعمق 6 سم على الجوانب.","الوجه الخلفي من أكريليك شفاف صلب بسماكة 6 مم."],"en":["The back face of (Restaurant name) is made of white acrylic 3 mm thick, and 6 cm depth on the sides.","The back face is made of clear solid acrylic 6 mm thick."]},
    "src": [
      "17"
    ],
    "name": {
      "en": "Restaurant Sign — Metal + Golden Stainless Letters",
      "ar": "لافتة مطعم — حروف معدنية واستانلس ذهبي"
    },
    "spec": {
      "en": [
        "The front face of (Restaurant name) is made of metal channel letters, 1.25 mm thick, and 3cm depth on the sides.",
        "The back face of (Restaurant name) is made of white acrylic 3 mm thick, and 6 cm depth on the sides.",
        "The front face of (Restaurant type) is made of golden stainless steel channel letters, 1.25 mm thick, and 3cm depth on the sides.",
        "The back face is made of clear solid acrylic 6 mm thick.",
        "The front face of (Restaurant name) is painted with high quality Duco paint in red color",
        "Side lighting (white led light Samsung high power 12V).",
        "Power supply is waterproof (IP67) 12V.",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles."
      ],
      "ar": [
        "الوجه الأمامي لكلمة (اسم المطعم) من حروف معدنية مجوّفة بسماكة 1.25 مم وعمق 3 سم على الجوانب.",
        "الوجه الخلفي لكلمة (اسم المطعم) من أكريليك أبيض بسماكة 3 مم وعمق 6 سم على الجوانب.",
        "الوجه الأمامي لكلمة (نوع المطعم) من حروف استانلس ستيل ذهبي مجوّفة بسماكة 1.25 مم وعمق 3 سم على الجوانب.",
        "الوجه الخلفي من أكريليك شفاف صلب بسماكة 6 مم.",
        "الوجه الأمامي لكلمة (اسم المطعم) مدهون بدهان دوكو عالي الجودة باللون الأحمر.",
        "إضاءة جانبية (LED أبيض سامسونج عالي القدرة 12V).",
        "مصدر الطاقة مقاوم للماء (IP67) 12V.",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية."
      ]
    },
    "attrs": {
      "mat": "حروف معدنية",
      "thk": "1.25 مم",
      "fin": "شفاف",
      "lit": "LED جانبي 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S17",
    "fam": "letters",
    "head": {
      "ar": "لافتة مطعم",
      "en": "Restaurant Sign"
    },
    "sec": "S2",
    "src": [
      "18"
    ],
    "name": {
      "en": "Restaurant Sign — Outlined Metal Frame + Blue Acrylic",
      "ar": "لافتة مطعم — إطار معدني مفرّغ وأكريليك أزرق"
    },
    "spec": {
      "en": [
        "The sign background of logo is made of white acrylic, 6 mm thick, and 10 cm depth on the sides.",
        "The logo background is laser engraved and 3mm thick acrylic is installed in the dark blue, sky blue and ice blue colors.",
        "The back face is made of metal background, 1.25 mm thick, and 3 cm depth on the sides.",
        "The front face of the sign is made of outline metal frame, 1.25 mm thick, and 6 cm depth on the sides with blue acrylic fixed on the back.",
        "The back face of the sign is made of metal channel letters 1.25 mm thick, and 2 cm depth on the sides.",
        "High quality polyester electrostatic paint in white color from inside.",
        "High quality polyester electrostatic paint in blue color from outside.",
        "Lighting (White Led Light Samsung High Power 12V).",
        "Power supply is waterproof (IP67) 12V.",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles."
      ],
      "ar": [
        "خلفية اللوجو من أكريليك أبيض بسماكة 6 مم وعمق 10 سم على الجوانب.",
        "خلفية اللوجو محفورة بالليزر مع تركيب أكريليك بسماكة 3 مم بألوان الأزرق الغامق والأزرق السماوي والأزرق الجليدي.",
        "الوجه الخلفي من خلفية معدنية بسماكة 1.25 مم وعمق 3 سم على الجوانب.",
        "الوجه الأمامي للافتة من إطار معدني مفرّغ بسماكة 1.25 مم وعمق 6 سم على الجوانب مع أكريليك أزرق مثبت من الخلف.",
        "الوجه الخلفي للافتة من حروف معدنية مجوّفة بسماكة 1.25 مم وعمق 2 سم على الجوانب.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأبيض من الداخل.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأزرق من الخارج.",
        "إضاءة (LED أبيض سامسونج عالي القدرة 12V).",
        "مصدر الطاقة مقاوم للماء (IP67) 12V.",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية."
      ]
    },
    "attrs": {
      "mat": "أكريليك",
      "thk": "6 مم",
      "fin": "بوليستر إلكتروستاتيك أبيض",
      "lit": "LED 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S18",
    "fam": "letters",
    "head": {
      "ar": "لافتة مطعم",
      "en": "Restaurant Sign"
    },

    "body": {"ar":["الوجه الخلفي من خشب (MDF) بسماكة 15 مم."],"en":["The back face is made of wood (MDF) 15 mm thick."]},
    "src": [
      "19"
    ],
    "name": {
      "en": "Restaurant Sign — Metal Channel Letters on MDF",
      "ar": "لافتة مطعم — حروف معدنية على خلفية MDF"
    },
    "spec": {
      "en": [
        "The front face is made of metal channel letters, 1 mm thick, and 3 cm depth on the sides.",
        "The back face is made of wood (MDF) 15 mm thick.",
        "High quality polyester electrostatic paint in blue color from outside."
      ],
      "ar": [
        "الوجه الأمامي من حروف معدنية مجوّفة بسماكة 1 مم وعمق 3 سم على الجوانب.",
        "الوجه الخلفي من خشب (MDF) بسماكة 15 مم.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأزرق من الخارج."
      ]
    },
    "attrs": {
      "mat": "حروف معدنية",
      "thk": "1 مم",
      "fin": "بوليستر إلكتروستاتيك أزرق",
      "lit": "بدون إضاءة",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S19",
    "fam": "stand",
    "head": {
      "ar": "ستاند مطعم",
      "en": "Illuminated Restaurant Stand"
    },

    "body": {"ar":["الهيكل المعدني من علب حديد ومكسو بألواح ألومنيوم كومبوزيت مبثوقة (تكسية) للخلفية.","خلفية اللوجو من أكريليك أبيض بسماكة 6 مم وعمق 10 سم على الجوانب.","خلفية اللوجو محفورة بالليزر مع تركيب أكريليك بسماكة 3 مم بألوان الأزرق الغامق والأزرق السماوي والأزرق الجليدي.","الوجه الخلفي من خلفية معدنية بسماكة 1.25 مم وعمق 3 سم على الجوانب.","الوجه الخلفي للافتة من حروف معدنية مجوّفة بسماكة 1.25 مم وعمق 2 سم على الجوانب."],"en":["The metal structure is made of iron cans and covered with extruded aluminum composite panel (cladding) for background.","The sign background of logo is made of white acrylic, 6 mm thick, and 10 cm depth on the sides.","The logo background is laser engraved and 3mm thick acrylic is installed in the dark blue, sky blue and ice blue colors.","The back face is made of metal background, 1.25 mm thick, and 3 cm depth on the sides.","The back face of the sign is made of metal channel letters 1.25 mm thick, and 2 cm depth on the sides."]},
    "src": [
      "20"
    ],
    "name": {
      "en": "Illuminated Restaurant Stand — Double-Sided",
      "ar": "ستاند مطعم مضيء — على الوجهين"
    },
    "spec": {
      "en": [
        "Implementation and supply of double-sided illuminated stands consisting of the following:",
        "The metal structure is made of iron cans and covered with extruded aluminum composite panel (cladding) for background.",
        "The metal structure is painted with rust-resistant paint.",
        "The sign background of logo is made of white acrylic, 6 mm thick, and 10 cm depth on the sides.",
        "The logo background is laser engraved and 3mm thick acrylic is installed in the dark blue, sky blue and ice blue colors.",
        "The back face is made of metal background, 1.25 mm thick, and 3 cm depth on the sides.",
        "The front face of the sign is made of outline metal frame, 1.25 mm thick, and 6 cm depth on the sides with blue acrylic fixed on the back.",
        "The back face of the sign is made of metal channel letters 1.25 mm thick, and 2 cm depth on the sides.",
        "High quality polyester electrostatic paint in white color from inside.",
        "High quality polyester electrostatic paint in blue color from outside.",
        "Lighting (White Led Light Samsung High Power 12V).",
        "Power supply is waterproof (IP67) 12V."
      ],
      "ar": [
        "الهيكل المعدني من علب حديد ومكسو بألواح ألومنيوم كومبوزيت مبثوقة (تكسية) للخلفية.",
        "الهيكل المعدني مدهون بدهان مقاوم للصدأ.",
        "خلفية اللوجو من أكريليك أبيض بسماكة 6 مم وعمق 10 سم على الجوانب.",
        "خلفية اللوجو محفورة بالليزر مع تركيب أكريليك بسماكة 3 مم بألوان الأزرق الغامق والأزرق السماوي والأزرق الجليدي.",
        "الوجه الخلفي من خلفية معدنية بسماكة 1.25 مم وعمق 3 سم على الجوانب.",
        "الوجه الأمامي للافتة من إطار معدني مفرّغ بسماكة 1.25 مم وعمق 6 سم على الجوانب مع أكريليك أزرق مثبت من الخلف.",
        "الوجه الخلفي للافتة من حروف معدنية مجوّفة بسماكة 1.25 مم وعمق 2 سم على الجوانب.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأبيض من الداخل.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأزرق من الخارج.",
        "إضاءة (LED أبيض سامسونج عالي القدرة 12V).",
        "مصدر الطاقة مقاوم للماء (IP67) 12V."
      ]
    },
    "attrs": {
      "mat": "هيكل حديد",
      "thk": "6 مم",
      "fin": "بوليستر إلكتروستاتيك أبيض",
      "lit": "LED 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S20",
    "fam": "lounge",
    "head": {
      "ar": "لافتة صالة كبار الزوار الخارجية",
      "en": "Executive Lounge Outdoor Sign"
    },

    "body": {"ar":["خلفية اللافتة من أكريليك شفاف بسماكة 8 مم.","الوجه الخلفي من خشب (MDF) بسماكة 15 مم."],"en":["The sign background is made of transparent acrylic, 8 mm thick.","The back face is made of wood (MDF) 15 mm thick."]},
    "src": [
      "21",
      "22"
    ],
    "name": {
      "en": "Executive Lounge Outdoor Sign",
      "ar": "لافتة صالة كبار الزوار الخارجية"
    },
    "spec": {
      "en": [
        "The sign background is made of transparent acrylic, 8 mm thick.",
        "The front face is made of golden stainless steel channel letters (304), 1 mm thick, and 2.5 cm depth on the sides.",
        "The back face is made of wood (MDF) 15 mm thick."
      ],
      "ar": [
        "خلفية اللافتة من أكريليك شفاف بسماكة 8 مم.",
        "الوجه الأمامي من حروف استانلس ستيل ذهبي (304) مجوّفة بسماكة 1 مم وعمق 2.5 سم على الجوانب.",
        "الوجه الخلفي من خشب (MDF) بسماكة 15 مم."
      ]
    },
    "attrs": {
      "mat": "ستانلس ستيل 304 (ذهبي)",
      "thk": "1 مم",
      "fin": "شفاف",
      "lit": "بدون إضاءة",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S21",
    "fam": "lounge",
    "head": {
      "ar": "لافتة مكتب استقبال المطاعم",
      "en": "Welcome Desk Sign for Restaurants"
    },
    "sec": "S3",
    "src": [
      "23"
    ],
    "name": {
      "en": "Welcome Desk Sign for Restaurants",
      "ar": "لافتة مكتب استقبال المطاعم"
    },
    "spec": {
      "en": [
        "Double layer acrylic 6 mm thick with 4 golden screws."
      ],
      "ar": [
        "أكريليك طبقتين بسماكة 6 مم مع 4 مسامير ذهبية."
      ]
    },
    "attrs": {
      "mat": "أكريليك",
      "thk": "6 مم",
      "fin": "غير محدد",
      "lit": "بدون إضاءة",
      "ins": "مسامير تثبيت"
    }
  },
  {
    "id": "S22",
    "fam": "stand",
    "head": {
      "ar": "ستاند تحذير «ممنوع الغطس»",
      "en": "No Diving Warning Stand"
    },
    "sec": "S4",
    "src": [
      "24",
      "25",
      "27",
      "30",
      "31",
      "32",
      "33",
      "34",
      "35"
    ],
    "name": {
      "en": "No Diving Warning Stand — Double-Sided",
      "ar": "ستاند تحذير «ممنوع الغطس» — على الوجهين"
    },
    "spec": {
      "en": [
        "Double-sided warning stand.",
        "High quality polyester electrostatic paint in white color."
      ],
      "ar": [
        "ستاند تحذيري على الوجهين.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأبيض."
      ]
    },
    "attrs": {
      "mat": "غير محدد",
      "thk": "غير محدد",
      "fin": "بوليستر إلكتروستاتيك أبيض",
      "lit": "بدون إضاءة",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S23",
    "fam": "stand",
    "head": {
      "ar": "ستاند لوحة معلومات الحمام",
      "en": "Pool Information Board Stand"
    },
    "sec": "S4",
    "src": [
      "26",
      "37"
    ],
    "name": {
      "en": "Pool Information Board Stand — Double-Sided",
      "ar": "ستاند لوحة معلومات الحمام — على الوجهين"
    },
    "spec": {
      "en": [
        "The information board sign consists of a 4 cm aluminum poster frame (easy open) attached to two layers of 6 mm thick acrylic, transparent and white acrylic, on both sides.",
        "High-quality outdoor print vinyl installed behind a transparent acrylic layer."
      ],
      "ar": [
        "لوحة المعلومات من برواز بوستر ألومنيوم 4 سم (فتح سهل) مثبت على طبقتين أكريليك بسماكة 6 مم (شفاف وأبيض) على الوجهين.",
        "طباعة فينيل خارجية عالية الجودة مثبتة خلف طبقة الأكريليك الشفافة."
      ]
    },
    "attrs": {
      "mat": "ألومنيوم",
      "thk": "6 مم",
      "fin": "شفاف",
      "lit": "بدون إضاءة",
      "ins": "برواز بوستر ألومنيوم"
    }
  },
  {
    "id": "S24",
    "fam": "stand",
    "head": {
      "ar": "ستاند مواعيد فتح وغلق الحمام",
      "en": "Pool Opening Hours Stand"
    },
    "sec": "S4",
    "src": [
      "28",
      "29",
      "36"
    ],
    "name": {
      "en": "Pool Opening Hours Stand — Double-Sided",
      "ar": "ستاند مواعيد فتح وغلق الحمام — على الوجهين"
    },
    "spec": {
      "en": [
        "The regulations sign consists of a 4 cm aluminum poster frame (easy open) attached to two layers of 6 mm thick acrylic, transparent and white, on both sides.",
        "Regulations: High-quality outdoor print installed behind a transparent acrylic layer.",
        "High quality polyester electrostatic paint in white color.",
        "The stand is installed on two concrete bases."
      ],
      "ar": [
        "لوحة اللوائح من برواز بوستر ألومنيوم 4 سم (فتح سهل) مثبت على طبقتين أكريليك بسماكة 6 مم (شفاف وأبيض) على الوجهين.",
        "اللوائح: طباعة خارجية عالية الجودة مثبتة خلف طبقة أكريليك شفافة.",
        "دهان بوليستر إلكتروستاتيك عالي الجودة باللون الأبيض.",
        "تثبيت الستاند على قاعدتين خرسانيتين."
      ]
    },
    "attrs": {
      "mat": "ألومنيوم",
      "thk": "6 مم",
      "fin": "بوليستر إلكتروستاتيك أبيض",
      "lit": "بدون إضاءة",
      "ins": "برواز بوستر ألومنيوم"
    }
  },
  {
    "id": "S25",
    "fam": "stand",
    "head": {
      "ar": "ستاند نقطة تجمع",
      "en": "Assembly Point Stand"
    },
    "sec": "S4",
    "src": [
      "38"
    ],
    "name": {
      "en": "Assembly Point Stand — Double-Sided",
      "ar": "ستاند نقطة تجمع — على الوجهين"
    },
    "spec": {
      "en": [
        "The assembly point sign consists of a 4 cm aluminum poster frame (easy open) attached to two layers of 6 mm thick acrylic, transparent and white acrylic, on both sides.",
        "High-quality outdoor print vinyl installed behind a transparent acrylic layer."
      ],
      "ar": [
        "لوحة نقطة التجمع من برواز بوستر ألومنيوم 4 سم (فتح سهل) مثبت على طبقتين أكريليك بسماكة 6 مم (شفاف وأبيض) على الوجهين.",
        "طباعة فينيل خارجية عالية الجودة مثبتة خلف طبقة الأكريليك الشفافة."
      ]
    },
    "attrs": {
      "mat": "ألومنيوم",
      "thk": "6 مم",
      "fin": "شفاف",
      "lit": "بدون إضاءة",
      "ins": "برواز بوستر ألومنيوم"
    }
  },
  {
    "id": "S26",
    "fam": "sticker",
    "head": {
      "ar": "لافتة دورة مياه داخلية",
      "en": "Indoor Toilet Sign"
    },
    "sec": "S5",
    "src": [
      "39",
      "40",
      "41",
      "42",
      "50",
      "51"
    ],
    "name": {
      "en": "Indoor Toilet Sign — Men",
      "ar": "لافتة دورة مياه داخلية — رجال"
    },
    "spec": {
      "en": [
        "Signage fix with the appropriate adhesive on the door."
      ],
      "ar": [
        "تثبيت اللافتة بلاصق مناسب على الباب."
      ]
    },
    "attrs": {
      "mat": "غير محدد",
      "thk": "غير محدد",
      "fin": "غير محدد",
      "lit": "بدون إضاءة",
      "ins": "لاصق على الباب"
    }
  },
  {
    "id": "S27",
    "fam": "sticker",
    "head": {
      "ar": "لافتة دورة مياه خارجية",
      "en": "Outdoor Toilet Sign"
    },
    "sec": "S5",
    "src": [
      "43"
    ],
    "name": {
      "en": "Outdoor Toilet Sign — Men & Women",
      "ar": "لافتة دورة مياه خارجية — رجال وسيدات"
    },
    "spec": {
      "en": [
        "The back face is made of metal 1 mm thick, and 2 cm depth on sides.",
        "Lighting (warm white Led Back Light High Power 12V)."
      ],
      "ar": [
        "الوجه الخلفي من معدن بسماكة 1 مم وعمق 2 سم على الجوانب.",
        "إضاءة خلفية (LED أبيض دافئ عالي القدرة 12V)."
      ]
    },
    "attrs": {
      "mat": "غير محدد",
      "thk": "1 مم",
      "fin": "غير محدد",
      "lit": "LED خلفي 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S28",
    "fam": "sticker",
    "head": {
      "ar": "لافتة دورة مياه خارجية",
      "en": "Outdoor Toilet Sign"
    },
    "sec": "S5",
    "src": [
      "44"
    ],
    "name": {
      "en": "Outdoor Toilet Sign — Men",
      "ar": "لافتة دورة مياه خارجية — رجال"
    },
    "spec": {
      "en": [
        "The back face is made of metal 1 mm thick, and 2 cm depth on sides.",
        "Lighting (warm white Led Back Light High Power 12V)."
      ],
      "ar": [
        "الوجه الخلفي من معدن بسماكة 1 مم وعمق 2 سم على الجوانب.",
        "إضاءة خلفية (LED أبيض دافئ عالي القدرة 12V)."
      ]
    },
    "attrs": {
      "mat": "غير محدد",
      "thk": "1 مم",
      "fin": "غير محدد",
      "lit": "LED خلفي 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S29",
    "fam": "sticker",
    "head": {
      "ar": "لافتة دورة مياه خارجية",
      "en": "Outdoor Toilet Sign"
    },
    "sec": "S5",
    "src": [
      "45"
    ],
    "name": {
      "en": "Outdoor Toilet Sign — Women",
      "ar": "لافتة دورة مياه خارجية — سيدات"
    },
    "spec": {
      "en": [
        "The back face is made of metal 1 mm thick, and 2 cm depth on sides.",
        "Lighting (warm white Led Back Light High Power 12V)."
      ],
      "ar": [
        "الوجه الخلفي من معدن بسماكة 1 مم وعمق 2 سم على الجوانب.",
        "إضاءة خلفية (LED أبيض دافئ عالي القدرة 12V)."
      ]
    },
    "attrs": {
      "mat": "غير محدد",
      "thk": "1 مم",
      "fin": "غير محدد",
      "lit": "LED خلفي 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S30",
    "fam": "sticker",
    "head": {
      "ar": "لافتة دورة مياه خارجية",
      "en": "Outdoor Accessible Toilet Sign"
    },
    "sec": "S5",
    "src": [
      "46"
    ],
    "name": {
      "en": "Outdoor Accessible Toilet Sign",
      "ar": "لافتة دورة مياه خارجية — ذوي الاحتياجات الخاصة"
    },
    "spec": {
      "en": [
        "The back face is made of metal 1 mm thick, and 2 cm depth on sides.",
        "Lighting (warm white Led Back Light High Power 12V)."
      ],
      "ar": [
        "الوجه الخلفي من معدن بسماكة 1 مم وعمق 2 سم على الجوانب.",
        "إضاءة خلفية (LED أبيض دافئ عالي القدرة 12V)."
      ]
    },
    "attrs": {
      "mat": "غير محدد",
      "thk": "1 مم",
      "fin": "غير محدد",
      "lit": "LED خلفي 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S31",
    "fam": "sticker",
    "head": {
      "ar": "لافتة إرشادية أرضية",
      "en": "Floor Directional Sign"
    },
    "sec": "S5",
    "src": [
      "47"
    ],
    "name": {
      "en": "Floor Directional Sign",
      "ar": "لافتة إرشادية أرضية"
    },
    "spec": {
      "en": [
        "Signage fix with the appropriate adhesive on the wall."
      ],
      "ar": [
        "تثبيت اللافتة بلاصق مناسب على الحائط."
      ]
    },
    "attrs": {
      "mat": "غير محدد",
      "thk": "غير محدد",
      "fin": "غير محدد",
      "lit": "بدون إضاءة",
      "ins": "لاصق على الحائط"
    }
  },
  {
    "id": "S32",
    "fam": "stand",
    "head": {
      "ar": "ستاند إرشادي",
      "en": "Illuminated Directional Stand"
    },
    "sec": "S6",
    "src": [
      "48"
    ],
    "name": {
      "en": "Illuminated Directional Stand — Double-Sided",
      "ar": "ستاند إرشادي مضيء — على الوجهين"
    },
    "spec": {
      "en": [
        "Execution and supply only, without installation, of double-sided illuminated directional stands consisting of the following:",
        "Aluminum Sheet mounted on RHS frame.",
        "The metal structure is painted with rust-resistant paint.",
        "2 mm Aluminum plate cut to shape and painted to match PMS 7531.",
        "Text & Graphics stencil cut backed with white acrylic 5 mm thick.",
        "Base aluminum sheet mounted on RHS frame with 10 mm base plate.",
        "internally warm white LED light high power behind precision cut graphics with translucent white acrylic backer."
      ],
      "ar": [
        "ألواح ألومنيوم مثبتة على إطار من قطاعات حديد مربعة (RHS).",
        "الهيكل المعدني مدهون بدهان مقاوم للصدأ.",
        "لوح ألومنيوم بسماكة 2 مم مقصوص على الشكل ومدهون مطابقًا للون PMS 7531.",
        "النصوص والرسومات مقصوصة استنسل ومُدعّمة بأكريليك أبيض بسماكة 5 مم.",
        "لوح ألومنيوم للقاعدة مثبت على إطار RHS مع قاعدة بسماكة 10 مم، وإضاءة LED أبيض دافئ عالي القدرة من الداخل خلف رسومات مقصوصة بدقة مع ظهر أكريليك أبيض شبه شفاف."
      ]
    },
    "attrs": {
      "mat": "ألومنيوم",
      "thk": "2 مم",
      "fin": "شفاف",
      "lit": "LED 12V",
      "ins": "إطار RHS على قواعد"
    }
  },
  {
    "id": "S33",
    "fam": "building",
    "head": {
      "ar": "لافتة رقم مبنى",
      "en": "Building Number Sign"
    },

    "body": {"ar":["الوجه الخلفي من أكريليك أبيض بسماكة 3 مم وعمق 6 سم على الجوانب."],"en":["The back face is made of white acrylic 3 mm thick, and 6 cm depth on the sides."]},
    "src": [
      "49"
    ],
    "name": {
      "en": "Building Number Sign — Top of Building",
      "ar": "لافتة رقم مبنى — أعلى المبنى"
    },
    "spec": {
      "en": [
        "The front face is made of golden stainless steel (304) channel letters, 1.25 mm thick, and 3 cm depth on the sides.",
        "The back face is made of white acrylic 3 mm thick, and 6 cm depth on the sides.",
        "Lighting (Warm White Shadow Led Light High Power 12V).",
        "Power supply is waterproof (IP67) 12V.",
        "All electrical connections are made of (Elsewedy Electric) and all work is carried out in accordance with industry principles."
      ],
      "ar": [
        "الوجه الأمامي من حروف استانلس ستيل ذهبي (304) مجوّفة بسماكة 1.25 مم وعمق 3 سم على الجوانب.",
        "الوجه الخلفي من أكريليك أبيض بسماكة 3 مم وعمق 6 سم على الجوانب.",
        "إضاءة (LED أبيض دافئ Shadow عالي القدرة 12V).",
        "مصدر الطاقة مقاوم للماء (IP67) 12V.",
        "جميع التوصيلات الكهربائية من (السويدي إلكتريك) وجميع الأعمال منفّذة وفق الأصول الصناعية."
      ]
    },
    "attrs": {
      "mat": "ستانلس ستيل 304 (ذهبي)",
      "thk": "1.25 مم",
      "fin": "غير محدد",
      "lit": "LED 12V",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S34",
    "fam": "sticker",
    "head": {
      "ar": "لافتة صحة وسلامة",
      "en": "Health & Safety Sign"
    },
    "sec": "S6",
    "src": [
      "52",
      "54"
    ],
    "name": {
      "en": "Health & Safety Sign",
      "ar": "لافتة صحة وسلامة"
    },
    "spec": {
      "en": [
        "Signage fix with the appropriate adhesive on the door."
      ],
      "ar": [
        "تثبيت اللافتة بلاصق مناسب على الباب."
      ]
    },
    "attrs": {
      "mat": "غير محدد",
      "thk": "غير محدد",
      "fin": "غير محدد",
      "lit": "بدون إضاءة",
      "ins": "لاصق على الباب"
    }
  },
  {
    "id": "S35",
    "fam": "roomnum",
    "head": {
      "ar": "لافتة رقم دور",
      "en": "Floor Number Sign"
    },

    "body": {"ar":["الوجه الخلفي من خشب أبيض (MDF) بسماكة 15 مم."],"en":["The back face is made of white wood (MDF) 15 mm."]},
    "src": [
      "53"
    ],
    "name": {
      "en": "Floor Number Sign",
      "ar": "لافتة رقم دور"
    },
    "spec": {
      "en": [
        "The front face is made of brushed stainless steel (304) channel letters, 1 mm thick, and 2 cm depth on the sides.",
        "The back face is made of white wood (MDF) 15 mm."
      ],
      "ar": [
        "الوجه الأمامي من حروف استانلس ستيل (304) مصنفر مجوّفة بسماكة 1 مم وعمق 2 سم على الجوانب.",
        "الوجه الخلفي من خشب أبيض (MDF) بسماكة 15 مم."
      ]
    },
    "attrs": {
      "mat": "ستانلس ستيل 304 (مصنفر)",
      "thk": "1 مم",
      "fin": "مصنفر",
      "lit": "بدون إضاءة",
      "ins": "غير محدد"
    }
  },
  {
    "id": "S36",
    "fam": "sticker",
    "head": {
      "ar": "لافتة خطة إخلاء",
      "en": "Evacuation Plan Sign"
    },
    "sec": "S6",
    "src": [
      "55"
    ],
    "name": {
      "en": "Evacuation Plan Sign",
      "ar": "لافتة خطة إخلاء"
    },
    "spec": {
      "en": [
        "High-quality printing.",
        "Double-sided tape is applied to the sign's back."
      ],
      "ar": [
        "طباعة عالية الجودة.",
        "شريط لاصق على الوجهين يتم لصقه على ظهر اللافتة."
      ]
    },
    "attrs": {
      "mat": "غير محدد",
      "thk": "غير محدد",
      "fin": "غير محدد",
      "lit": "بدون إضاءة",
      "ins": "غير محدد"
    }
  }
]
};

/* واجهة المكتبة: باني مواصفة من اختيارات جاهزة.
   يختار نوع اللافتة ← بتظهر اختيارات الخامة/التخانة/التشطيب/الإضاءة/التركيب
   (كلها قيم موجودة فعلاً في الـ٣٦ توصيف) + كتابة حرة لأي قيمة، ولون الدهان بيكتبه هو.
   النص النهائي بيتجمّع ويتكتب في الملاحظات. مفيش مقاسات إجبارية. */
(function () {
  var LIB = window.RHYTHM_SPEC_LIB;
  if (!LIB || !LIB.items || !LIB.items.length) return;
  var lang = 'ar';
  var curId = '';
  var autoBlock = '';
  var sel = freshSel();
  var openField = '';
  /* كل لافتة ليها حالتها لوحدها: المفتاح هو رقم اللافتة، واللافتة الجديدة بتبدأ من الأول */
  var signKey = '';
  var signStore = {};
  var newSeq = 0;
  function freshSel() {
    return { mat: '', thk: '', fin: '', lit: '', ins: '', color: '', size: '',
      _mat: '', _thk: '', _fin: '', _lit: '', _ins: '' };
  }
  /* مصدر كل خانة: seed = اتاخدت من التوصيف الأصلي، user = المستخدم اختارها أو كتبها */
  function freshSrc() { return { mat: '', thk: '', fin: '', lit: '', ins: '' }; }
  var srcOf = freshSrc();
  function saveState() {
    if (!signKey) return;
    signStore[signKey] = { curId: curId, sel: sel, autoBlock: autoBlock, srcOf: srcOf };
  }
  var secById = {};
  (LIB.sections || []).forEach(function (s) { secById[s.id] = s; });
  var FIELDS = [['mat', 'الخامة'], ['thk', 'التخانة'], ['fin', 'نوع الدهان'], ['lit', 'الإضاءة'], ['ins', 'التركيب']];
  var PAINTS = ['دوكو', 'بوليستر إلكتروستاتيك', 'بودرة', 'مطفي', 'مصنفر', 'شفاف'];

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'style') n.style.cssText = attrs[k];
      else if (k === 'cls') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }
  function nameOf(it) { return it.name[lang === 'en' ? 'en' : 'ar'] || it.name.ar; }
  /* الاقتراحات بتتاخد من بنود نفس عائلة اللافتة بس — الغياب من المكتبة مش دليل إن القيمة غلط،
     عشان كده الحرية في الكتابة موجودة دايماً ومفيش أي تحذير على القيمة المكتوبة */
  function famValues(it, f) {
    var outv = [];
    if (!it || !it.fam) return outv;
    LIB.items.forEach(function (o) {
      if (!o.fam || o.fam !== it.fam || !o.attrs) return;
      var v = o.attrs[f] || '';
      if (f === 'fin') v = paintOnly(v);
      if (v && v !== 'غير محدد' && outv.indexOf(v) < 0) outv.push(v);
    });
    return outv;
  }
  function optionsFor(it, f) {
    var base = (f === 'fin') ? PAINTS.slice() : [];
    famValues(it, f).forEach(function (v) { if (base.indexOf(v) < 0) base.push(v); });
    return base;
  }
  function famLabel(it) {
    var fm = it && LIB.families && LIB.families[it.fam];
    if (!fm) return '';
    return (lang === 'en' ? fm.en : fm.ar) || '';
  }
  function paintOnly(v) {
    if (!v || v === 'غير محدد') return '';
    var t = v;
    if (/RAL|PMS/i.test(t)) {
      t = (t.indexOf('دوكو') >= 0) ? 'دوكو' : (t.indexOf('بوليستر') >= 0 ? 'بوليستر إلكتروستاتيك' : '');
    }
    /* اللون بيتكتب لوحده في خانة اللون — بنشيله من نوع الدهان */
    t = t.replace(/\s*(أبيض|أسود|أحمر|أزرق|أخضر|رمادي|مطفي|مطفيًا|ذهبي|فضي)\s*$/,'').trim();
    return t;
  }

  function ready() {
    var form = document.getElementById('signForm');
    if (!form || form.dataset.libReady) return;
    var notes = form.querySelector('[name="notes"]');
    if (!notes) return;
    var notesLab = notes.closest('label') || notes.parentNode;

    var box = el('div', { cls: 'wide', id: 'specLibBox', style:
      'margin:2px 0 6px;padding:10px 12px;border:1px dashed #cfd8d0;border-radius:10px;background:#f7faf7' });
    var head = el('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap' });
    head.appendChild(el('b', { text: 'مكتبة توصيفات اللافتات (٣٦)', style: 'font-size:12px;color:#3f5a3a' }));
    var langBox = el('div', { id: 'libLang', style: 'display:flex;gap:4px' });
    [['ar', 'عربي'], ['en', 'English']].forEach(function (p) {
      langBox.appendChild(el('button', { type: 'button', 'data-l': p[0], text: p[1], style:
        'padding:4px 9px;font-size:11px;border:1px solid #cfd8d0;border-radius:7px;background:#fff;color:#3f5a3a;cursor:pointer;font-family:inherit' }));
    });
    head.appendChild(langBox);
    box.appendChild(head);
    box.appendChild(el('small', { text: 'اختار نوع اللافتة، وبعدين اختار من الاقتراحات (كلها من التوصيفات اللي عندك في نفس عائلة اللافتة). اللي مش موجود اكتبه بنفسك.',
      style: 'display:block;color:#6b7d6e;font-size:11px;margin:4px 0 6px;line-height:1.6' }));

    var labStyle = 'display:block;font-size:10.5px;font-weight:700;color:#5e6b62;margin-bottom:3px';
    var selStyle = 'width:100%;padding:8px;border:1px solid #d8e0d8;border-radius:8px;font-family:inherit;font-size:12px;box-sizing:border-box;background:#fff';

    var typeWrap = el('div', { style: 'margin-bottom:8px' });
    typeWrap.appendChild(el('label', { text: '١) نوع اللافتة', style: labStyle }));
    var typeSel = el('select', { id: 'libType', style: selStyle });
    typeWrap.appendChild(typeSel);
    typeWrap.appendChild(el('div', { id: 'libFam', style: 'font-size:10.5px;color:#6b7d6e;margin-top:4px;line-height:1.6' }));
    box.appendChild(typeWrap);

    var chipWrap = el('div', { id: 'libChips' });
    box.appendChild(chipWrap);

    var colourWrap = el('div', { style: 'margin:6px 0 8px' });
    colourWrap.appendChild(el('label', { text: 'لون الدهان / كود RAL اللي الفندق طلبه (اختياري)', style: labStyle }));
    var colourInp = el('input', { id: 'libColor', placeholder: 'مثال: RAL 7016 رمادي داكن', style: selStyle });
    colourWrap.appendChild(colourInp);
    box.appendChild(colourWrap);

    var sizeWrap = el('div', { style: 'margin-bottom:8px' });
    sizeWrap.appendChild(el('label', { text: 'المقاس (اختياري)', style: labStyle }));
    var sizeInp = el('input', { id: 'libSize', placeholder: 'مثال: 15.5 × 28 سم', style: selStyle });
    sizeWrap.appendChild(sizeInp);
    box.appendChild(sizeWrap);

    box.appendChild(el('label', { text: 'التوصيف النهائي (تقدر تعدّله بإيدك)', style: labStyle }));
    var out = el('textarea', { id: 'libOut', rows: '6', style:
      'width:100%;padding:8px;border:1px solid #d8e0d8;border-radius:8px;font-family:inherit;font-size:11.5px;line-height:1.7;box-sizing:border-box;background:#fff;color:#33463a' });
    box.appendChild(out);

    var row = el('div', { style: 'display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap' });
    var addBtn = el('button', { type: 'button', id: 'libAdd', text: 'أضف للملاحظات', style:
      'padding:8px 14px;font-size:12px;border:1px solid #548d12;border-radius:8px;background:#76bc21;color:#fff;cursor:pointer;font-family:inherit;font-weight:700' });
    var origBtn = el('button', { type: 'button', id: 'libOrig', text: 'التوصيف الأصلي كامل', style:
      'padding:8px 12px;font-size:11.5px;border:1px solid #cfd8d0;border-radius:8px;background:#fff;color:#3f5a3a;cursor:pointer;font-family:inherit' });
    row.appendChild(addBtn); row.appendChild(origBtn);
    var state = el('span', { id: 'libState', style: 'font-size:11px;color:#5b7a3a' });
    row.appendChild(state);
    box.appendChild(row);

    var anchor = document.getElementById('specLab') || notesLab;
    anchor.parentNode.insertBefore(box, anchor);

    function paintLang() {
      Array.prototype.forEach.call(langBox.children, function (b) {
        var on = b.getAttribute('data-l') === lang;
        b.style.background = on ? '#76bc21' : '#fff';
        b.style.color = on ? '#fff' : '#3f5a3a';
        b.style.borderColor = on ? '#548d12' : '#cfd8d0';
        b.style.fontWeight = on ? '700' : '400';
      });
    }
    function current() {
      for (var i = 0; i < LIB.items.length; i++) if (LIB.items[i].id === curId) return LIB.items[i];
      return null;
    }
    function paintChips() {
      chipWrap.textContent = '';
      var famEl = document.getElementById('libFam');
      if (famEl) famEl.textContent = famLabel(current()) ? ('العائلة: ' + famLabel(current())) : '';
      FIELDS.forEach(function (f) {
        var w = el('div', { style: 'margin-bottom:8px' });
        w.appendChild(el('label', { text: f[1], style: labStyle }));
        var cur = valueOf(f[0]);
        var btn = el('button', { type: 'button', 'data-open': f[0], style:
          'width:100%;text-align:start;padding:9px 10px;border:1px solid ' + (openField === f[0] ? '#76bc21' : '#d8e0d8') +
          ';border-radius:8px;background:#fff;font-family:inherit;font-size:12px;color:' + (cur ? '#263238' : '#8a978f') +
          ';display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer;box-sizing:border-box' });
        btn.appendChild(el('span', { text: cur || 'اختار…' }));
        btn.appendChild(el('span', { text: openField === f[0] ? '▴' : '▾', style: 'color:#76bc21;font-size:11px' }));
        w.appendChild(btn);
        if (openField === f[0]) {
          var panel = el('div', { style:
            'margin-top:4px;border:1px solid #d8e0d8;border-radius:8px;background:#fff;max-height:200px;overflow:auto;box-shadow:0 6px 16px rgba(0,0,0,.10)' });
          var opts = optionsFor(current(), f[0]);
          if (!opts.length) {
            panel.appendChild(el('div', { text: 'مفيش اقتراح للـ' + f[1] + ' في العائلة دي — اكتب القيمة اللي الفندق طلبها.',
              style: 'padding:9px 10px;font-size:11px;color:#6b7d6e;line-height:1.6;border-bottom:1px solid #f0f4f0' }));
          }
          opts.forEach(function (v) {
            panel.appendChild(el('button', { type: 'button', 'data-f': f[0], 'data-v': v, text: v, style:
              'display:block;width:100%;text-align:start;padding:9px 10px;border:0;border-bottom:1px solid #f0f4f0;background:' +
              (sel[f[0]] === v ? '#f0f8e8' : '#fff') + ';font-family:inherit;font-size:12px;color:#263238;cursor:pointer;font-weight:' +
              (sel[f[0]] === v ? '700' : '400') }));
          });
          panel.appendChild(el('button', { type: 'button', 'data-f': f[0], 'data-v': '__free', text: '+ اكتب قيمة تانية',
            style: 'display:block;width:100%;text-align:start;padding:9px 10px;border:0;background:#fff;font-family:inherit;font-size:12px;color:#548d12;font-weight:700;cursor:pointer' }));
          w.appendChild(panel);
        }
        if (f[0] === 'thk' && !valueOf('thk') && sel.mat) {
          var sug = matThicknesses(sel.mat);
          w.appendChild(el('div', { text: sug.length
              ? 'المكتبة بتستخدم مع ' + sel.mat + ': ' + sug.join('، ') + ' — أو اكتب التخانة اللي الفندق طلبها'
              : 'مفيش بنود في المكتبة بالخامة دي — اكتب التخانة اللي الفندق طلبها',
            style: 'font-size:10.5px;color:#6b7d6e;margin-top:4px;line-height:1.6' }));
        }
        if (sel[f[0]] === '__free') {
          w.appendChild(el('input', { 'data-free': f[0], value: sel['_' + f[0]] || '', placeholder: 'اكتب القيمة', style:
            'width:100%;margin-top:4px;padding:8px;border:1px solid #d8e0d8;border-radius:8px;font-family:inherit;font-size:12px;box-sizing:border-box' }));
        }
        chipWrap.appendChild(w);
      });
    }
    function valueOf(f) {
      if (sel[f] === '__free') return (sel['_' + f] || '').trim();
      return sel[f] || '';
    }
    /* التخانات اللي المكتبة نفسها بتستخدمها مع الخامة دي (من غير أي حكم على غيرها) */
    function matThicknesses(mat) {
      var outv = [];
      if (!mat) return outv;
      LIB.items.forEach(function (o) {
        if (!o.attrs || o.attrs.mat !== mat) return;
        var v = o.attrs.thk || '';
        if (v && v !== 'غير محدد' && outv.indexOf(v) < 0) outv.push(v);
      });
      return outv;
    }
    /* تغيير الخامة: القيم الموروثة من التوصيف الأصلي مش مؤكدة للخامة الجديدة،
       فبتتشال لحد ما المستخدم يختارها بنفسه. اللي المستخدم اختاره أو كتبه مبيتلمسش. */
    function applyMaterialChange() {
      var it = current();
      if (!it || !it.attrs) return;
      var own = it.attrs.mat || '';
      if (sel.mat && sel.mat === own) {
        ['thk', 'fin'].forEach(function (k) {
          if (srcOf[k] === 'user') return;
          var v = it.attrs[k] || '';
          if (k === 'fin') v = paintOnly(v);
          sel[k] = (v && v !== 'غير محدد') ? v : '';
          sel['_' + k] = '';
          srcOf[k] = sel[k] ? 'seed' : '';
        });
        return;
      }
      var cleared = [];
      ['thk', 'fin'].forEach(function (k) {
        if (srcOf[k] === 'seed' && sel[k]) {
          sel[k] = '';
          sel['_' + k] = '';
          srcOf[k] = '';
          cleared.push(k === 'thk' ? 'التخانة' : 'نوع الدهان');
        }
      });
      return cleared.length ? (cleared.join(' و ') + ' اللي كانوا متأخدين من التوصيف الأصلي اتشالوا — اختارهم للخامة الجديدة') : '';
    }
    function compose() {
      var it = current();
      var lines = [];
      /* عنوان محايد: نوع اللافتة بس — من غير أي استنتاج لمكوّن الخامة */
      if (it) lines.push((it.head && (it.head[lang === 'en' ? 'en' : 'ar'])) || nameOf(it));
      FIELDS.forEach(function (f) {
        var v = valueOf(f[0]);
        if (!v) return;
        if (f[0] === 'fin' && sel.color) v += ' — ' + sel.color;
        lines.push(f[1] + ': ' + v);
        /* الخلفية/الجسم بنص المكتبة بالحرف، وبتظهر بس لما الخامة المختارة هي خامة البند نفسه
           (لو المستخدم غيّر الخامة منبقاش نأكد حاجة المكتبة قالته على بند تاني) */
        if (f[0] === 'mat' && it && it.body && it.attrs && v === (it.attrs.mat || '')) {
          var bl = it.body[lang === 'en' ? 'en' : 'ar'] || it.body.ar || [];
          if (bl.length) lines.push((lang === 'en' ? 'الخلفية/الجسم (Body): ' : 'الخلفية/الجسم: ') + bl.join(' '));
        }
      });
      if (sel.color && !valueOf('fin')) lines.push('الدهان: ' + sel.color);
      if (sel.size) lines.push('المقاس: ' + sel.size);
      out.value = lines.join('\n');
    }
    function paintTypes() {
      typeSel.textContent = '';
      var lastSec = '';
      LIB.items.forEach(function (it) {
        if (it.sec !== lastSec) {
          lastSec = it.sec;
          var s = secById[it.sec];
          typeSel.appendChild(el('optgroup', { label: s ? (lang === 'en' ? s.name.en : s.name.ar) : it.sec }));
        }
        typeSel.appendChild(el('option', { value: it.id, text: nameOf(it) }));
      });
      if (curId) typeSel.value = curId;
    }
    function seed() {
      var it = current();
      if (!it || !it.attrs) return;
      FIELDS.forEach(function (f) {
        var v = it.attrs[f[0]] || '';
        if (f[0] === 'fin') v = paintOnly(v);
        sel[f[0]] = (v && v !== 'غير محدد') ? v : '';
        sel['_' + f[0]] = '';
        srcOf[f[0]] = sel[f[0]] ? 'seed' : '';
      });
      /* اللون والمقاس بيتحفظوا للافتة دي بس، مش بيتوارثوا من لافتة تانية */
      sel.color = (colourInp.value || '').trim();
      sel.size = (sizeInp.value || '').trim();
      paintChips();
      compose();
    }
    function clearLegacy() {
      var legacy = document.getElementById('specSel');
      if (legacy) {
        legacy.value = '';
        var lh = document.getElementById('specHint');
        if (lh) lh.style.display = 'none';
      }
    }
    /* ملكية النص: إحنا بنستبدل بس النص اللي إحنا كتبناه بالحرف للافتة دي.
       أي كلام تاني في الملاحظات (حتى لو شبه التوصيف) مش بتاعنا ومش بنلمسه. */
    function syncNotes() {
      var text = (out.value || '').trim();
      if (!text) return;
      var cur = notes.value || '';
      if (autoBlock && cur.indexOf(autoBlock) >= 0) {
        if (autoBlock === text) return;
        notes.value = cur.replace(autoBlock, text);
        autoBlock = text;
        saveState();
        state.textContent = 'اتحدث في الملاحظات ✓';
      } else if (!cur.trim()) {
        notes.value = text;
        autoBlock = text;
        saveState();
        state.textContent = 'اتضاف للملاحظات ✓';
      } else {
        autoBlock = '';
        saveState();
        state.textContent = 'الملاحظات فيها كلامك — اضغط «أضف للملاحظات»';
        return;
      }
      notes.dispatchEvent(new Event('input', { bubbles: true }));
      clearLegacy();
    }
    function add() {
      var text = (out.value || '').trim();
      if (!text) return;
      var raw = notes.value || '';
      var cur = raw.trim();
      if (autoBlock && raw.indexOf(autoBlock) >= 0) {
        if (autoBlock === text) { state.textContent = 'النص ده موجود في الملاحظات بالفعل'; return; }
        notes.value = raw.replace(autoBlock, text);
        autoBlock = text;
        state.textContent = 'اتحدث مكانه في الملاحظات ✓';
      } else {
        if (cur.indexOf(text) >= 0) { state.textContent = 'النص ده موجود في الملاحظات بالفعل'; return; }
        notes.value = cur ? (cur + '\n\n' + text) : text;
        autoBlock = text;
        state.textContent = 'اتضاف ✓';
      }
      saveState();
      notes.dispatchEvent(new Event('input', { bubbles: true }));
      clearLegacy();
      try { notes.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    }
    var origBox = null;
    function originalText(it) {
      var lines = lang === 'en' ? it.spec.en : it.spec.ar;
      return lines.map(function (l) { return '• ' + l; }).join('\n');
    }
    function toggleOriginal() {
      var it = current();
      if (!it) return;
      if (!origBox) {
        origBox = el('div', { id: 'libOrigBox', style:
          'display:none;margin-top:8px;padding:8px 10px;border:1px solid #e2e8e2;border-radius:8px;background:#fff' });
        var oh = el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px' });
        oh.appendChild(el('b', { text: 'التوصيف الأصلي من المكتبة (للمراجعة)', style: 'font-size:11px;color:#5e6b62' }));
        var copyBtn = el('button', { type: 'button', id: 'libOrigAdd', text: 'ضيفه للملاحظات', style:
          'padding:5px 9px;font-size:10.5px;border:1px solid #cfd8d0;border-radius:7px;background:#fff;color:#3f5a3a;cursor:pointer;font-family:inherit' });
        oh.appendChild(copyBtn);
        origBox.appendChild(oh);
        origBox.appendChild(el('div', { id: 'libOrigText', style: 'font-size:11px;line-height:1.8;color:#44524a;white-space:pre-wrap' }));
        row.parentNode.insertBefore(origBox, row.nextSibling);
        copyBtn.addEventListener('click', function () {
          var t = (document.getElementById('libOrigText').textContent || '').trim();
          var cur = (notes.value || '').trim();
          if (!t) return;
          if (cur.indexOf(t) >= 0) { state.textContent = 'التوصيف الأصلي موجود بالفعل'; return; }
          notes.value = cur ? (cur + '\n\n' + t) : t;
          autoBlock = null;
          state.textContent = 'التوصيف الأصلي اتضاف ✓';
          notes.dispatchEvent(new Event('input', { bubbles: true }));
          clearLegacy();
        });
      }
      var shown = origBox.style.display === 'block';
      origBox.style.display = shown ? 'none' : 'block';
      document.getElementById('libOrigText').textContent = originalText(it);
      origBtn.textContent = shown ? 'التوصيف الأصلي كامل' : 'إخفاء التوصيف الأصلي';
    }

    typeSel.addEventListener('change', function () {
      curId = typeSel.value;
      state.textContent = '';
      seed();
      syncNotes();
      saveState();
    });
    chipWrap.addEventListener('click', function (e) {
      var opener = e.target.closest('button[data-open]');
      if (opener) {
        var f0 = opener.getAttribute('data-open');
        openField = (openField === f0) ? '' : f0;
        paintChips();
        return;
      }
      var b = e.target.closest('button[data-f]');
      if (!b) return;
      var f = b.getAttribute('data-f'), v = b.getAttribute('data-v');
      if (v === '__free') {
        sel[f] = '__free';
        openField = '';
        paintChips();
        compose();
        var inp = chipWrap.querySelector('[data-free="' + f + '"]');
        if (inp) inp.focus();
        saveState();
        return;
      }
      sel[f] = (sel[f] === v) ? '' : v;
      srcOf[f] = sel[f] ? 'user' : '';
      openField = '';
      var matMsg = (f === 'mat') ? applyMaterialChange() : '';
      paintChips();
      compose();
      syncNotes();
      saveState();
      if (matMsg) state.textContent = matMsg;
    });
    chipWrap.addEventListener('input', function (e) {
      var f = e.target.getAttribute('data-free');
      if (!f) return;
      sel['_' + f] = e.target.value;
      srcOf[f] = 'user';
      compose();
      syncNotes();
      saveState();
    });
    out.addEventListener('input', function () {
      state.textContent = 'النص اتعدّل بإيدك — أي تغيير في الاختيارات هيعيد تكوينه';
    });
    colourInp.addEventListener('input', function () { sel.color = colourInp.value.trim(); compose(); syncNotes(); saveState(); });
    sizeInp.addEventListener('input', function () { sel.size = sizeInp.value.trim(); compose(); syncNotes(); saveState(); });
    langBox.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-l]');
      if (!b) return;
      lang = b.getAttribute('data-l');
      paintLang(); paintTypes(); compose();
      saveState();
    });
    addBtn.addEventListener('click', add);
    origBtn.addEventListener('click', toggleOriginal);

    paintLang();
    paintTypes();
    curId = LIB.items[0].id;
    typeSel.value = curId;
    seed();

    var modal = document.getElementById('signModal');
    if (modal) new MutationObserver(function () {
      if (!modal.classList.contains('open')) return;
      signKey = (form.elements.id && form.elements.id.value) || ('new-' + (++newSeq));
      var st = signStore[signKey];
      if (!st) {
        /* لافتة اتسجلت قبل كده: بنربط حالتها بنص التوصيف اللي إحنا كتبناه في ملاحظاتها */
        var nv0 = notes.value || '';
        var ks = Object.keys(signStore);
        for (var ki = 0; ki < ks.length; ki++) {
          var cand = signStore[ks[ki]];
          if (cand && cand.autoBlock && nv0.indexOf(cand.autoBlock) >= 0) { st = cand; signStore[signKey] = cand; break; }
        }
      }
      if (st) {
        if (st.curId) curId = st.curId;
        sel = st.sel;
        srcOf = st.srcOf || freshSrc();
        autoBlock = st.autoBlock || '';
      } else {
        /* لافتة جديدة أو لافتة ملهاش حالة محفوظة: نبدأ من أول نوع في المكتبة */
        sel = freshSel();
        srcOf = freshSrc();
        autoBlock = '';
        curId = LIB.items[0].id;
      }
      openField = '';
      colourInp.value = sel.color || '';
      sizeInp.value = sel.size || '';
      state.textContent = '';
      paintTypes();
      /* لو النص اللي إحنا كتبناه للافتة دي لسه موجود زي ما هو، بنكمّل عليه؛
         غير كده بنبدأ من قيم المكتبة من غير ما نلمس الملاحظات */
      if (autoBlock && (notes.value || '').indexOf(autoBlock) >= 0) { paintChips(); compose(); }
      else { autoBlock = ''; seed(); }
      saveState();
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });

    form.dataset.libReady = '1';
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
