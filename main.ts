import { JSONSchema, SizeCalculator, documentStats, collectionStats, databaseStats, shardKey } from "./SizeCalculator";

const PRODUCT_NUMBER = 1e5;
const CUSTOMER_NUMBER = 1e7;
const ORDERLINE_NUMBER = 4e9;
const WAREHOUSE_NUMBER = 200;
const BRAND_NUMBER = 5000;

const CATEGORIES_PER_PRODUCT = 2;
const ORDERLINE_PER_PRODUCT = ORDERLINE_NUMBER / PRODUCT_NUMBER; // Moyenne du nombre de commandes par produit

const NUMBER_SERVERS = 1000;

// --------- BASIC SCHEMAS AND STATS ---------

// Product
const prod_schema: JSONSchema = {
  type: "object",
  properties: {
    IDP: {
      type: "integer",
    },
    name: {
      type: "string",
    },
    price: {
      type: "number",
    },
    brand: {
      type: "string",
    },
    description: {
      type: "string",
    },
    image_url: {
      type: "string",
    },
  },
  required: ["IDP", "name", "price", "brand", "description", "image_url"],
};
const prod_docStats: documentStats = {
  description: "longstring",
};
const prod_collStats: collectionStats = { numberOfDocuments: PRODUCT_NUMBER, documentStats: prod_docStats, name: "Product" };

// Category
const cat_schema: JSONSchema = {
  type: "object",
  properties: {
    title: {
      type: "string",
    },
  },
  required: ["title"],
};
const cat_docStats: documentStats = {};
// const cat_collStats: collectionStats = { numberOfDocuments: ???, documentStats: cat_docStats, name: "Category" }; // MISSING STATISTICS

// Supplier
const supp_schema: JSONSchema = {
  type: "object",
  properties: {
    IDS: {
      type: "integer",
    },
    name: {
      type: "string",
    },
    SIRET: {
      type: "integer",
    },
    headOffice: {
      type: "string",
    },
    Revenue: {
      type: "integer",
    },
  },
  required: ["IDS", "name", "SIRET", "headOffice", "Revenue"],
};
const supp_docStats: documentStats = {};
// const supp_collStats: collectionStats = { numberOfDocuments: ???, documentStats: supp_docStats, name: "Supplier" }; // MISSING STATISTICS

// Stock
const st_schema: JSONSchema = {
  type: "object",
  properties: {
    IDP: {
      type: "integer",
    },
    IDW: {
      type: "integer",
    },
    quantity: {
      type: "integer",
    },
    location: {
      type: "string",
    },
  },
  required: ["quantity", "location"],
};
const st_docStats: documentStats = {};
const st_collStats: collectionStats = { numberOfDocuments: PRODUCT_NUMBER * WAREHOUSE_NUMBER, documentStats: st_docStats, name: "Stock" };

// Warehouse
const wa_schema: JSONSchema = {
  type: "object",
  properties: {
    IDW: {
      type: "integer",
    },
    address: {
      type: "string",
    },
    capacity: {
      type: "integer",
    },
  },
  required: ["IDW", "address", "capacity"],
};
const wa_docStats: documentStats = {};
const wa_collStats: collectionStats = { numberOfDocuments: WAREHOUSE_NUMBER, documentStats: wa_docStats, name: "Warehouse" };

// OrderLine
const ol_schema: JSONSchema = {
  type: "object",
  properties: {
    IDP: {
      type: "integer",
    },
    IDC: {
      type: "integer",
    },
    date: {
      type: "string",
    },
    quantity: {
      type: "integer",
    },
    deliveryDate: {
      type: "string",
    },
    comment: {
      type: "string",
    },
    grade: {
      type: "number",
    },
  },
  required: ["date", "quantity", "deliveryDate", "comment", "grade"],
};
const ol_docStats: documentStats = {
  date: "date",
  deliveryDate: "date",
  comment: "longstring",
};
const ol_collStats: collectionStats = { numberOfDocuments: ORDERLINE_NUMBER, documentStats: ol_docStats, name: "OrderLine" };

// Client
const cl_schema: JSONSchema = {
  type: "object",
  properties: {
    IDC: {
      type: "integer",
    },
    ln: {
      type: "string",
    },
    fn: {
      type: "string",
    },
    address: {
      type: "string",
    },
    nationality: {
      type: "string",
    },
    birthDate: {
      type: "string",
    },
    email: {
      type: "string",
    },
  },
  required: ["IDC", "ln", "fn", "address", "nationality", "birthDate", "email"],
};
const cl_docStats: documentStats = {
  birthDate: "date",
};
const cl_collStats: collectionStats = { numberOfDocuments: CUSTOMER_NUMBER, documentStats: cl_docStats, name: "Client" };

// --------- COMPLEX SCHEMAS AND STATS ---------

// Prod{[Cat],Supp} : Product fused with list of Categories and Supplier
const prodFusion1_schema: JSONSchema = {
  type: "object",
  properties: {
    IDP: {
      type: "integer",
    },
    name: {
      type: "string",
    },
    price: {
      type: "number",
    },
    brand: {
      type: "string",
    },
    description: {
      type: "string",
    },
    image_url: {
      type: "string",
    },
    categories: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: {
            type: "string",
          },
        },
        required: ["title"],
      },
    },
    supplier: {
      type: "object",
      properties: {
        IDS: {
          type: "integer",
        },
        name: {
          type: "string",
        },
        SIRET: {
          type: "integer",
        },
        headOffice: {
          type: "string",
        },
        Revenue: {
          type: "integer",
        },
      },
      required: ["IDS", "name", "SIRET", "headOffice", "Revenue"],
    },
  },
  required: ["IDP", "name", "price", "brand", "description", "image_url", "categories", "supplier"],
};
const prodFusion1_docStats: documentStats = {
  description: "longstring",
  categories: { avg: CATEGORIES_PER_PRODUCT },
};
const prodFusion1_collStats: collectionStats = { numberOfDocuments: PRODUCT_NUMBER, documentStats: prodFusion1_docStats, name: "Prod{[Cat],Supp}" };

// Prod{[Cat],Supp,[St]} : Product fused with list of Categories, Supplier and list of Stocks
const prodFusion2_schema: JSONSchema = {
  type: "object",
  properties: {
    IDP: {
      type: "integer",
    },
    name: {
      type: "string",
    },
    price: {
      type: "number",
    },
    brand: {
      type: "string",
    },
    description: {
      type: "string",
    },
    image_url: {
      type: "string",
    },
    categories: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: {
            type: "string",
          },
        },
        required: ["title"],
      },
    },
    supplier: {
      type: "object",
      properties: {
        IDS: {
          type: "integer",
        },
        name: {
          type: "string",
        },
        SIRET: {
          type: "integer",
        },
        headOffice: {
          type: "string",
        },
        Revenue: {
          type: "integer",
        },
      },
      required: ["IDS", "name", "SIRET", "headOffice", "Revenue"],
    },
    stocks: {
      type: "array",
      items: {
        type: "object",
        properties: {
          IDW: {
            type: "integer",
          },
          quantity: {
            type: "integer",
          },
          location: {
            type: "string",
          },
        },
        required: ["quantity", "location"],
      },
    },
  },
  required: ["IDP", "name", "price", "brand", "description", "image_url", "categories", "supplier", "stocks"],
};
const prodFusion2_docStats: documentStats = {
  description: "longstring",
  categories: { avg: CATEGORIES_PER_PRODUCT },
  stocks: { avg: WAREHOUSE_NUMBER },
};
const prodFusion2_collStats: collectionStats = { numberOfDocuments: PRODUCT_NUMBER, documentStats: prodFusion2_docStats, name: "Prod{[Cat],Supp,[St]}" };

// St{Prod{[Cat],Supp}} : Stock fused with Product fused with list of Categories and Supplier
const stFusion_schema: JSONSchema = {
  type: "object",
  properties: {
    IDW: {
      type: "integer",
    },
    quantity: {
      type: "integer",
    },
    location: {
      type: "string",
    },
    product: prodFusion1_schema,
  },
  required: ["IDW", "quantity", "location", "product"],
};
const stFusion_docStats: documentStats = {
  description: "longstring", // product.description - TODO: Gérer les objets imbriqués
  categories: { avg: CATEGORIES_PER_PRODUCT }, // product.categories
};
const stFusion_collStats: collectionStats = { numberOfDocuments: PRODUCT_NUMBER * WAREHOUSE_NUMBER, documentStats: stFusion_docStats, name: "St{Prod{[Cat],Supp}}" };

// OL{Prod{[Cat],Supp}} : OrderLine fused with Product fused with list of Categories and Supplier
const olFusion_schema: JSONSchema = {
  type: "object",
  properties: {
    IDC: {
      type: "integer",
    },
    date: {
      type: "string",
    },
    quantity: {
      type: "integer",
    },
    deliveryDate: {
      type: "string",
    },
    comment: {
      type: "string",
    },
    grade: {
      type: "number",
    },
    product: prodFusion1_schema,
  },
  required: ["IDP", "IDC", "date", "quantity", "deliveryDate", "comment", "grade", "product"],
};
const olFusion_docStats: documentStats = {
  date: "date",
  deliveryDate: "date",
  comment: "longstring",
  description: "longstring", // product.description
  categories: { avg: CATEGORIES_PER_PRODUCT }, // product.categories
};
const olFusion_collStats: collectionStats = { numberOfDocuments: ORDERLINE_NUMBER, documentStats: olFusion_docStats, name: "OL{Prod{[Cat],Supp}}" };

// Prod{[Cat],Supp,[OL]} : Product fused with list of Categories, Supplier and list of OrderLines
const prodFusion3_schema: JSONSchema = {
  type: "object",
  properties: {
    IDP: {
      type: "integer",
    },
    name: {
      type: "string",
    },
    price: {
      type: "number",
    },
    brand: {
      type: "string",
    },
    description: {
      type: "string",
    },
    image_url: {
      type: "string",
    },
    categories: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: {
            type: "string",
          },
        },
        required: ["title"],
      },
    },
    supplier: {
      type: "object",
      properties: {
        IDS: {
          type: "integer",
        },
        name: {
          type: "string",
        },
        SIRET: {
          type: "integer",
        },
        headOffice: {
          type: "string",
        },
        Revenue: {
          type: "integer",
        },
      },
      required: ["IDS", "name", "SIRET", "headOffice", "Revenue"],
    },
    orderLines: {
      type: "array",
      items: {
        type: "object",
        properties: {
          IDC: {
            type: "integer",
          },
          date: {
            type: "string",
          },
          quantity: {
            type: "integer",
          },
          deliveryDate: {
            type: "string",
          },
          comment: {
            type: "string",
          },
          grade: {
            type: "number",
          },
        },
        required: ["IDC", "date", "quantity", "deliveryDate", "comment", "grade"],
      },
    },
  },
  required: ["IDP", "name", "price", "brand", "description", "image_url", "categories", "supplier", "orderLines"],
};
const prodFusion3_docStats: documentStats = {
  description: "longstring",
  categories: { avg: CATEGORIES_PER_PRODUCT },
  orderLines: {
    avg: ORDERLINE_PER_PRODUCT,
  },
  date: "date", // orderLines.date
  deliveryDate: "date", // orderLines.deliveryDate
  comment: "longstring", // orderLines.comment
};
const prodFusion3_collStats: collectionStats = { numberOfDocuments: PRODUCT_NUMBER, documentStats: prodFusion3_docStats, name: "Prod{[Cat],Supp,[OL]}" };

// --------- DATABASES ---------

// Database 1 : Prod{[Cat],Supp}, St, Wa, OL, Cl
const db1_stats: databaseStats = [
  { schema: prodFusion1_schema, collectionStats: prodFusion1_collStats },
  { schema: st_schema, collectionStats: st_collStats },
  { schema: wa_schema, collectionStats: wa_collStats },
  { schema: ol_schema, collectionStats: ol_collStats },
  { schema: cl_schema, collectionStats: cl_collStats },
];

// Database 2 : Prod{[Cat],Supp, [St]}, Wa, OL, Cl
const db2_stats: databaseStats = [
  { schema: prodFusion2_schema, collectionStats: prodFusion2_collStats },
  { schema: wa_schema, collectionStats: wa_collStats },
  { schema: ol_schema, collectionStats: ol_collStats },
  { schema: cl_schema, collectionStats: cl_collStats },
];

// Database 3 : St{Prod{[Cat],Supp}}, Wa, OL, Cl
const db3_stats: databaseStats = [
  { schema: stFusion_schema, collectionStats: stFusion_collStats },
  { schema: wa_schema, collectionStats: wa_collStats },
  { schema: ol_schema, collectionStats: ol_collStats },
  { schema: cl_schema, collectionStats: cl_collStats },
];

// Database 4 : St, Wa, OL{Prod{[Cat],Supp}}, Cl
const db4_stats: databaseStats = [
  { schema: st_schema, collectionStats: st_collStats },
  { schema: wa_schema, collectionStats: wa_collStats },
  { schema: olFusion_schema, collectionStats: olFusion_collStats },
  { schema: cl_schema, collectionStats: cl_collStats },
];

// Database 5 : Prod{[Cat],Supp, [OL]}, St, Wa, Cl
const db5_stats: databaseStats = [
  { schema: prodFusion3_schema, collectionStats: prodFusion3_collStats },
  { schema: st_schema, collectionStats: st_collStats },
  { schema: wa_schema, collectionStats: wa_collStats },
  { schema: cl_schema, collectionStats: cl_collStats },
];

// --------- SIZE CALCULATIONS ---------

// const documentSC = new SizeCalculator(prodFusion2_docStats);
// documentSC.computeDocumentSize(prodFusion2_schema, "Prod{[Cat],Supp, [St]}", true);

// const collectionSC = new SizeCalculator(ol_collStats);
// collectionSC.computeCollectionSize(ol_schema, true);

const db1_SC = new SizeCalculator(db1_stats);
const db1Size = db1_SC.computeDatabaseSize(true);

const db2_SC = new SizeCalculator(db2_stats);
const db2Size = db2_SC.computeDatabaseSize(true);

const db3_SC = new SizeCalculator(db3_stats);
const db3Size = db3_SC.computeDatabaseSize(true);

const db4_SC = new SizeCalculator(db4_stats);
const db4Size = db4_SC.computeDatabaseSize(true);

const db5_SC = new SizeCalculator(db5_stats);
const db5Size = db5_SC.computeDatabaseSize(true);

console.log("\n----- SUMMARY OF DATABASE SIZES -----\n");
console.log("Database 1 Size:", db1Size / 1e9, "GB");
console.log("Database 2 Size:", db2Size / 1e9, "GB");
console.log("Database 3 Size:", db3Size / 1e9, "GB");
console.log("Database 4 Size:", db4Size / 1e9, "GB");
console.log("Database 5 Size:", db5Size / 1e9, "GB");

// --------- SHARDING DISTRIBUTION CALCULATIONS ---------
const IDP_shardKey: shardKey = { key: "IDP", distinctValues: PRODUCT_NUMBER };
const IDW_shardKey: shardKey = { key: "IDW", distinctValues: WAREHOUSE_NUMBER };
const IDC_shardKey: shardKey = { key: "IDC", distinctValues: CUSTOMER_NUMBER };
const brand_shardKey: shardKey = { key: "brand", distinctValues: BRAND_NUMBER };

const st_sharding_SC = new SizeCalculator(st_collStats);
const ol_sharding_SC = new SizeCalculator(ol_collStats);
const prod_sharding_SC = new SizeCalculator(prod_collStats);

console.log("\n----- SHARDING DISTRIBUTION ESTIMATIONS -----\n");
const shardingDistribution1 = st_sharding_SC.computeDistribution(IDP_shardKey, NUMBER_SERVERS, true);
const shardingDistribution2 = st_sharding_SC.computeDistribution(IDW_shardKey, NUMBER_SERVERS, true);
const shardingDistribution3 = ol_sharding_SC.computeDistribution(IDC_shardKey, NUMBER_SERVERS, true);
const shardingDistribution4 = ol_sharding_SC.computeDistribution(IDP_shardKey, NUMBER_SERVERS, true);
const shardingDistribution5 = prod_sharding_SC.computeDistribution(IDP_shardKey, NUMBER_SERVERS, true);
const shardingDistribution6 = prod_sharding_SC.computeDistribution(brand_shardKey, NUMBER_SERVERS, true);
