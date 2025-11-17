/*
Compute la taille d'un document à partir de :
- nombre de champ avec chaque type de données (JSON schema)
- Pour chaque array, avoir le nombre moyen d'éléments (statistiques)

Compute la taille d'une collection à partir de :
- taille moyenne d'un document
- nombre de documents dans la collection (statistiques)

Compute la taille totale de la base de données à partir de :
- taille de chaque collection

CAS À GÉRER :
- boolean ✅
- string ✅
- integer ✅
- number ✅
- date (spécial string) ✅
- longstring (spécial string) ✅
- object ✅
- array d'objets ✅
- array de types primitifs (string, number, etc) ✅
- array de types spéciaux (date, longstring) ✅

*/

const numberClients = 1000;
const numberProducts = 500;
const numberOrderLines = 10000;
const numberWarehouses = 10;

const SIZE_BOOLEAN = 1;
const SIZE_NUMBER = 8;
const SIZE_STRING = 80;
const SIZE_DATE = 20;
const SIZE_LONG_STRING = 200;
const SIZE_KEY = 12;

export type JSONSchema =
  | {
      type: "string" | "number" | "integer" | "boolean";
      required?: never;
    }
  | {
      type: "object";
      properties: Record<string, JSONSchema>;
      required?: string[];
    }
  | {
      type: "array";
      items: JSONSchema;
      required?: never;
    };

/* Exemple de JSONSchema:
{
    "$schema": "http://json-schema.org/draft-04/schema#",
    "type": "object",
    "properties": {
        "IDP": {
            "type": "integer"
        },
        "name": {
            "type": "string"
        },
        "price": {
            "type": "object",
            "properties": {
                "value": {
                    "type": "number"
                },
                "currency": {
                    "type": "string"
                },
                "TVA": {
                    "type": "number"
                }
            },
            "required": [
                "value",
                "currency",
                "TVA"
            ]
        },
        "brand": {
            "type": "string"
        },
        "description": {
            "type": "string"
        },
        "image_url": {
            "type": "string"
        },
        "categories": {
            "type": "array",
            "items": [
                {
                    "type": "object",
                    "properties": {
                        "title": {
                            "type": "string"
                        }
                    },
                    "required": [
                        "title"
                    ]
                },
                {
                    "type": "object",
                    "properties": {
                        "title": {
                            "type": "string"
                        }
                    },
                    "required": [
                        "title"
                    ]
                }
            ]
        },
        "supplier": {
            "type": "object",
            "properties": {
                "IDS": {
                    "type": "integer"
                },
                "name": {
                    "type": "string"
                },
                "SIRET": {
                    "type": "string"
                },
                "headOffice": {
                    "type": "string"
                },
                "Revenue": {
                    "type": "integer"
                }
            },
            "required": [
                "IDS",
                "name",
                "SIRET",
                "headOffice",
                "Revenue"
            ]
        }
    },
    "required": [
        "IDP",
        "name",
        "price",
        "brand",
        "description",
        "image_url",
        "categories",
        "supplier"
    ]
}

*/

export type arrayStat = { avg: number; type?: "date" | "longstring" };
export const isArrayStat = (obj: any): obj is arrayStat => {
  return typeof obj === "object" && "avg" in obj;
};

export type statistics = Record<string, number | "date" | "longstring" | arrayStat>;
/* Exemple de statistiques  :
{
  "categories": {
    "avg": 3 // Array d'en moyenne 3 éléments
  }, 
  "stocks": {
    "avg": 200 // Array d'en moyenne 200 éléments
  },
  "deliveryDate": "date" // Type date pour cette propriété
  "deliveryDates": {
    "avg": 5, // Array d'en moyenne 5 éléments
    "type": "date" // Type spécial pour les éléments de l'array
  },
  "comment": "longstring" // Type long-string pour cette propriété
}

CAUTION: En l'état, suppose qu'aucune sous-propriétés ne partagent le même nom. (Tout mis à plat)
TODO: Résoudre pour warehouses.address et client.address, product.name et supplier.name, stock.quantity et orderLine.quantity
*/

export class SizeCalculator {
  private count = {
    boolean: 0,
    number: 0,
    string: 0,
    date: 0,
    longstring: 0,
    object: 0,
    array: 0,
  };
  private stats: statistics;

  // Constructeur qui récupère les statistiques globales
  constructor(stats: statistics) {
    this.stats = stats;
  }

  private log(key: string, type: string, size?: number) {
    if (type === "object") {
      console.log(`${key} is ${type}`);
    } else if (type === "array") {
      console.log(`${key} is ${type}`);
    } else {
      console.log(`${key} is ${type}: +${size}B (+${SIZE_KEY}B key)`);
    }
  }

  private computeSchemaSize(schema: JSONSchema, currentKey: string): number {
    const stat = this.stats[currentKey]; // Stats de la propriété courante

    switch (schema.type) {
      case "boolean":
        this.count.boolean += 1;
        this.log(currentKey, "boolean", SIZE_BOOLEAN);
        return SIZE_BOOLEAN;

      case "number":
      case "integer":
        this.count.number += 1;
        this.log(currentKey, "number/integer", SIZE_NUMBER);
        return SIZE_NUMBER;

      case "string":
        if (stat === "date" || (isArrayStat(stat) && stat.type === "date")) {
          this.count.date += 1;
          this.log(currentKey, "date", SIZE_DATE);
          return SIZE_DATE;
        }
        if (stat === "longstring" || (isArrayStat(stat) && stat.type === "longstring")) {
          this.count.longstring += 1;
          this.log(currentKey, "longstring", SIZE_LONG_STRING);
          return SIZE_LONG_STRING;
        }

        this.count.string += 1;
        this.log(currentKey, "string", SIZE_STRING);
        return SIZE_STRING;

      case "object":
        this.count.object += 1;
        this.log(currentKey, "object");
        let totalSize = 0;
        for (const key in schema.properties) {
          totalSize += this.computeSchemaSize(schema.properties[key], key);
        }
        return totalSize;

      case "array": // Chaque élément de l'array a la même structure
        if (!(currentKey in this.stats)) throw new Error(`Missing statistics for array property "${currentKey}".`);
        if (!isArrayStat(stat)) throw new Error(`Invalid statistics for array property "${currentKey}".`);

        this.count.array += 1;
        this.log(currentKey, "array");
        const elementSize = this.computeSchemaSize(schema.items, currentKey);
        this.log(currentKey, "array", stat.avg * elementSize);
        return stat.avg * elementSize;
    }
  }

  public logCount(): Record<string, number> {
    console.log("Final counts of data types:");
    for (const [key, value] of Object.entries(this.count)) {
      console.log(`${key}: ${value}`);
    }
    return this.count;
  }

  public computeDocumentSize(schema: JSONSchema): number {
    return this.computeSchemaSize(schema, "Document");
  }
}
