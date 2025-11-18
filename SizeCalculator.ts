/* TP1 de Big Data Structure - Team DIA2B

I - PREMIÈRE PARTIE : DATABASE SIZE CALCULATOR

OBJECTIFS :
Compute la taille d'un document à partir de :
- nombre de champ avec chaque type de données (JSONSchema)
- Pour chaque array, avoir le nombre moyen d'éléments (statistiques)

Compute la taille d'une collection à partir de :
- taille moyenne d'un document
- nombre de documents dans la collection (statistiques)

Compute la taille totale de la base de données à partir de :
- taille de chaque collection

HYPOTHÈSE FORTE :
"date" et "longstring" ne sont pas des types natifs JSON Schema, ils devront donc être spécifiés dans les statistiques.

CAS À GÉRER :
- boolean ✅
- string ✅
- integer ✅
- number ✅
- date (spécial string) ✅
- longstring (spécial string) ✅
- object ✅
- array d'object ✅
- array de types primitifs (string, number, etc) ✅
- array de types spéciaux (date, longstring) ✅
- keys (enlever celles des éléments d'array) ✅

À FAIRE :
- Gérer les objets imbriquées (ex: product.description) ❌
- Gérer les arrays imbriqués (ex: orders.items[0].product.name) ❌
- Améliorer le logging des clés (ex: stocks[0] → stocks[199]) ❌


II - DEUXIÈME PARTIE : SHARDING STRATEGIES

OBJECTIF :
Compute le nombre de documents par serveur pour une stratégie de sharding donnée
Formule pour (Coll, ShardKey): nb_docs_per_server = nb_docs_total / min(nb_servers, nb_disctincts_shardkey) (Tous les docs d'un même serveur ont la même ShardKey)

Compute le nombre de documents distincts pour une stratégie de sharding donnée
Formule pour (Coll, ShardKey): nb_disctincts_docs_per_server = nb_distincs_shardkey / nb_servers

HYPOTHÈSE FORTE :
Le sharding est uniforme



*/
const SIZE = {
  boolean: 1,
  number: 8,
  string: 80,
  date: 20,
  longstring: 200,
  key: 12,
};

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
export function isJSONSchema(obj: any): obj is JSONSchema {
  if (obj === null || typeof obj !== "object" || !("type" in obj)) return false;

  switch (obj.type) {
    case "string":
    case "number":
    case "integer":
    case "boolean":
      return true;

    case "object":
      if (!("properties" in obj) || typeof obj.properties !== "object") return false;
      for (const key in obj.properties) {
        if (!isJSONSchema(obj.properties[key])) return false;
      }
      return true;

    case "array":
      if (!("items" in obj) || !isJSONSchema(obj.items)) return false;
      return true;

    default:
      return false;
  }
}

export type arrayStat = { avg: number; type?: "date" | "longstring" };
export const isArrayStat = (obj: any): obj is arrayStat => typeof obj === "object" && "avg" in obj;

/* Exemple de statistiques  :
{
  "categories": {
    "avg": 3 // Array d'en moyenne 3 éléments
  }, 
  "stocks": {
    "avg": 200 // Array d'en moyenne 200 éléments
  },
  "deliveryDate": "date" // Type spécial (date) pour cette propriété
  "deliveryDates": {
    "avg": 5, // Array d'en moyenne 5 éléments
    "type": "date" // Type spécial (date) pour les éléments de l'array
  },
  "comment": "longstring" // Type spécial (longstring) pour cette propriété
}

CAUTION: En l'état, suppose qu'aucune sous-propriétés ne partagent le même nom ou quelles sont du même type spécial le cas échéant. (Tout mis à plat)
*/

export type documentStats = Record<string, "date" | "longstring" | arrayStat>; // | Record<string, documentStats>; // TODO: Gérer les objets imbriqués
export function isDocumentStats(obj: any): obj is documentStats {
  return typeof obj === "object" && Object.values(obj).every((val) => val === "date" || val === "longstring" || isArrayStat(val));
}

export type collectionStats = { numberOfDocuments: number; documentStats: documentStats; name?: string };
export function isCollectionStats(obj: any): obj is collectionStats {
  return typeof obj === "object" && "numberOfDocuments" in obj && "documentStats" in obj && typeof obj.numberOfDocuments === "number" && isDocumentStats(obj.documentStats);
}

export type databaseStats = { schema: JSONSchema; collectionStats: collectionStats }[];
export function isDatabaseStats(obj: any): obj is databaseStats {
  return (
    Array.isArray(obj) && obj.every((val) => !!val && typeof val === "object" && "schema" in val && "collectionStats" in val && isJSONSchema(val.schema) && isCollectionStats(val.collectionStats))
  );
}

export type shardKey = { key: string; distinctValues: number };

export class SizeCalculator {
  private documentStats: documentStats | undefined;
  private collectionStats: collectionStats | undefined;
  private databaseStats: databaseStats | undefined;
  private count: Record<string, string[]> = {
    keys: [],
    boolean: [],
    number: [],
    string: [],
    date: [],
    longstring: [],
    object: [],
    array: [],
  };

  // Constructeur qui récupère les statistiques globales
  constructor(stats: documentStats | collectionStats | databaseStats) {
    if (isDocumentStats(stats)) this.documentStats = stats;
    else if (isCollectionStats(stats)) {
      this.collectionStats = stats;
      this.documentStats = stats.documentStats;
    } else if (isDatabaseStats(stats)) this.databaseStats = stats;
    else throw new Error("Invalid statistics provided.");
  }

  private addToCount(type: string, key?: string) {
    // Début d'un objet racine
    if (!key) return;

    // Un élément d'array (key finisant par [index]) n'a pas de key propre
    if (!key.match(/(.*)\[(\d+)\]$/)) {
      this.count[type].push(key);
      this.count.keys.push(key);
    }
  }

  private resetCount() {
    this.count = {
      keys: [],
      boolean: [],
      number: [],
      string: [],
      date: [],
      longstring: [],
      object: [],
      array: [],
    };
  }

  private logCount(name?: string): Record<string, string[]> {
    console.log(`\nFinal counts of data types per document${name ? ` for ${name}` : ""}:`);
    for (const [key, values] of Object.entries(this.count)) {
      // TODO : Afficher les éléments d'array de tel sorte : stocks[0] → stocks[199]
      // TODO : Idéalement, arriver à un truc du genre : stocks[0].quantity → stocks[199].quantity

      const valuesSTR = `${values.slice(0, 10).join(", ")}${values.length > 10 ? ", ..." : ""}`;
      console.log(` • ${values.length} ${key}: ${valuesSTR}`);
    }
    return this.count;
  }

  private formatSize(size: number): string {
    if (size >= 1e9) {
      return `${(size / 1e9).toFixed(2)} GB (${size} bytes)`;
    } else if (size >= 1e6) {
      return `${(size / 1e6).toFixed(2)} MB (${size} bytes)`;
    } else if (size >= 1e3) {
      return `${(size / 1e3).toFixed(2)} KB (${size} bytes)`;
    } else {
      return size + " bytes";
    }
  }

  // currentKey === undefined pour le document racine et pour les éléments d'array
  private computeSchemaSize(schema: JSONSchema, currentKey?: string): number {
    if (!this.documentStats) throw new Error("Document statistics not provided.");
    if (!isJSONSchema(schema)) throw new Error("Invalid JSON Schema provided.");

    if (currentKey && currentKey.includes(".")) currentKey = currentKey.split(".").pop(); // Gérer les objets imbriqués (TODO: À améliorer pour les arrays imbriqués)
    const stat = currentKey ? this.documentStats[currentKey] : undefined; // Stats de la propriété courante

    switch (schema.type) {
      case "boolean":
        this.addToCount("boolean", currentKey);
        return SIZE["boolean"] + SIZE["key"];

      case "number":
      case "integer":
        this.addToCount("number", currentKey);
        return SIZE["number"] + SIZE["key"];

      case "string":
        if (stat === "date" || (isArrayStat(stat) && stat.type === "date")) {
          this.addToCount("date", currentKey);
          return SIZE["date"] + SIZE["key"];
        }
        if (stat === "longstring" || (isArrayStat(stat) && stat.type === "longstring")) {
          this.addToCount("longstring", currentKey);
          return SIZE["longstring"] + SIZE["key"];
        }

        this.addToCount("string", currentKey);
        return SIZE["string"] + SIZE["key"];
      case "object":
        this.addToCount("object", currentKey);

        let objectSize = 0;
        for (const key in schema.properties) {
          objectSize += this.computeSchemaSize(schema.properties[key], currentKey ? `${currentKey}.${key}` : key);
        }
        return objectSize + (currentKey ? 0 : SIZE["key"]);

      case "array": // Chaque élément de l'array a la même structure
        if (!stat) throw new Error(`Missing statistics for array property "${currentKey}".`);
        if (!isArrayStat(stat)) throw new Error(`Invalid statistics for array property "${currentKey}".`);

        this.addToCount("array", `${currentKey}[] (avg: ${stat.avg})`);
        let arraySize = 0;
        for (let i = 0; i < stat.avg; i++) {
          arraySize += this.computeSchemaSize(schema.items, `${currentKey}[${i}]`);
        }
        return arraySize + (currentKey ? 0 : SIZE["key"]);
    }
  }

  public computeDocumentSize(schema: JSONSchema, name?: string, log: boolean = false): number {
    if (!this.documentStats) throw new Error("Document statistics not provided.");

    this.resetCount();

    this.computeSchemaSize(schema);
    const size =
      this.count.boolean.length * SIZE["boolean"] +
      this.count.number.length * SIZE["number"] +
      this.count.string.length * SIZE["string"] +
      this.count.date.length * SIZE["date"] +
      this.count.longstring.length * SIZE["longstring"] +
      this.count.keys.length * SIZE["key"];

    if (log) {
      this.logCount(name);
      console.log(`\nEstimated document size: ${this.formatSize(size)}`);
    }

    return size;
  }

  public computeCollectionSize(schema: JSONSchema, log: boolean = false): number {
    if (!this.collectionStats) throw new Error(`Collection statistics not provided.`);
    this.documentStats = this.collectionStats.documentStats;

    const documentSize = this.computeDocumentSize(schema, this.collectionStats.name, log);
    const collectionSize = documentSize * this.collectionStats.numberOfDocuments;

    if (log) console.log(`Estimated collection size for ${this.collectionStats.numberOfDocuments} documents: ${this.formatSize(collectionSize)}\n`);

    return collectionSize;
  }

  public computeDatabaseSize(log: boolean = false): number {
    if (!this.databaseStats) throw new Error("Database statistics not provided.");

    let totalSize = 0;
    for (const { schema, collectionStats } of this.databaseStats) {
      this.collectionStats = collectionStats;

      totalSize += this.computeCollectionSize(schema, log);
      if (log) console.log(`----------------------------------------`);
    }

    if (log) console.log(`\nTOTAL DATABASE SIZE: ${this.formatSize(totalSize)}\n`);
    return totalSize;
  }

  public computeDistribution(shardKey: shardKey, numberOfServers: number, log: boolean = false): { docsPerServer: number; distinctValuesPerServer: number } {
    if (!this.collectionStats) throw new Error("Collection statistics not provided.");
    const { numberOfDocuments, name } = this.collectionStats;

    const distinctValuesPerServer = Math.ceil(shardKey.distinctValues / numberOfServers);
    const docsPerServer = Math.ceil(numberOfDocuments / Math.min(numberOfServers, shardKey.distinctValues));

    if (log) {
      console.log(`\nSharding distribution for shard key "${shardKey.key}"${name ? ` in collection "${name}"` : ""}:`);
      console.log(` • ${numberOfServers} servers`);
      console.log(` • ${numberOfDocuments} ${numberOfDocuments > 1 ? "documents" : "document"}`);
      console.log(` • ${shardKey.distinctValues} distinct "${shardKey.key}"`);
      console.log(` → ${numberOfDocuments}/${Math.min(numberOfServers, shardKey.distinctValues)} = ${docsPerServer} documents per server`);
      console.log(` → ${shardKey.distinctValues}/${numberOfServers} = ${distinctValuesPerServer} "${shardKey.key}" per server\n`);
    }

    return { docsPerServer, distinctValuesPerServer };
  }
}
