import { JSONSchema, SizeCalculator, statistics } from "./Chapter2/SizeCalculator";

// Exemple de schéma JSON d'un produit avec un fournisseur
const productSchema: JSONSchema = {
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

const productStats: statistics = {
  description: "longstring",
  categories: { avg: 2 },
};

const calculator = new SizeCalculator(productStats);

const documentSize = calculator.computeDocumentSize(productSchema);
console.log("\n");
calculator.logCount();

console.log(`Estimated document size: ${documentSize} bytes`);
