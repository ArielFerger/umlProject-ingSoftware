import { z } from "zod";

export type PatternGameMode = "clases" | "miembros" | "completo" | "examen";
export type UmlRelationKind =
  | "inheritance"
  | "implementation"
  | "association"
  | "aggregation"
  | "dependency";

export type PieceMember = {
  text: string;
  isStatic?: boolean;
  isAbstract?: boolean;
};

export type PieceCard = {
  id: string;
  stereotype?: string;
  name: string;
  kind: "class" | "member";
  attributes?: PieceMember[];
  methods?: PieceMember[];
  summary: string;
  distractor?: boolean;
  distractorReason?: string;
};

export type BlueprintSlot = {
  id: string;
  pieceId: string;
  accepts?: string[];
  kind: "class" | "member";
  x: number;
  y: number;
  w: number;
  h: number;
  stepNumber: number;
  roleLabel: string;
  hint: string;
};

export type BlueprintRelation = {
  id: string;
  kind: UmlRelationKind;
  label?: string;
  paths: string[];
  badgeX: number;
  badgeY: number;
  hint: string;
  explanation: string;
};

export type BlueprintNote = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lines: string[];
  anchorLine?: string;
};

export type BlueprintGroup = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  kind: "class-frame" | "subsystem";
  dividerY?: number;
};

export type PatternPuzzle = {
  id: string;
  name: string;
  spanishName: string;
  family: "Creacional" | "Estructural" | "Comportamiento";
  subtitle: string;
  viewBox: [number, number];
  groups?: BlueprintGroup[];
  notes?: BlueprintNote[];
  slots: BlueprintSlot[];
  relations: BlueprintRelation[];
  pieces: PieceCard[];
  takeaway: string;
};

export type UmlRelationOption = {
  kind: UmlRelationKind;
  label: string;
  short: string;
  description: string;
};

export const UML_RELATION_OPTIONS: readonly UmlRelationOption[] = [
  {
    kind: "inheritance",
    label: "Herencia",
    short: "Extiende clase",
    description: "Línea sólida con triángulo hueco hacia la superclase.",
  },
  {
    kind: "implementation",
    label: "Implementación",
    short: "Implementa interfaz",
    description: "Línea punteada con triángulo hueco hacia la interfaz.",
  },
  {
    kind: "association",
    label: "Asociación",
    short: "Referencia directa",
    description: "Línea sólida con flecha abierta hacia el objeto conocido.",
  },
  {
    kind: "aggregation",
    label: "Agregación",
    short: "Contiene referencia",
    description: "Rombo hueco en el contenedor con línea sólida hacia el contenido.",
  },
  {
    kind: "dependency",
    label: "Dependencia",
    short: "Crea o usa",
    description: "Línea punteada con flecha abierta hacia la clase usada o instanciada.",
  },
] as const;

const RELATION_LABEL_MAP: Record<UmlRelationKind, string> = {
  inheritance: "Herencia",
  implementation: "Implementación",
  association: "Asociación",
  aggregation: "Agregación",
  dependency: "Dependencia",
};

export const PATTERN_PUZZLES: readonly PatternPuzzle[] = [
  {
    id: "singleton",
    name: "Singleton",
    spanishName: "Instancia única",
    family: "Creacional",
    subtitle: "Controla la creación para que exista una única instancia compartida y accesible globalmente.",
    viewBox: [820, 390],
    groups: [
      {
        id: "singleton-frame",
        kind: "class-frame",
        label: "Singleton",
        x: 370,
        y: 40,
        w: 340,
        h: 215,
        dividerY: 137,
      },
    ],
    notes: [
      {
        id: "n-singleton",
        x: 370,
        y: 285,
        w: 340,
        h: 80,
        lines: [
          "if (instancia == null) {",
          "  instancia = new Singleton()",
          "}",
          "return instancia",
        ],
        anchorLine: "M 540 285 L 540 255",
      },
    ],
    slots: [
      {
        id: "cliente",
        pieceId: "cliente",
        kind: "class",
        x: 50,
        y: 120,
        w: 185,
        h: 95,
        stepNumber: 1,
        roleLabel: "Cliente",
        hint: "El Cliente nunca llama a new: pide el objeto único a través del punto de acceso estático.",
      },
      {
        id: "instancia",
        pieceId: "instancia",
        kind: "member",
        x: 384,
        y: 86,
        w: 312,
        h: 46,
        stepNumber: 2,
        roleLabel: "Atributo estático privado",
        hint: "La propia clase guarda en un atributo privado y estático la referencia a su única instancia.",
      },
      {
        id: "ctorPrivado",
        pieceId: "ctorPrivado",
        accepts: ["ctorPrivado", "obtener"],
        kind: "member",
        x: 384,
        y: 142,
        w: 312,
        h: 46,
        stepNumber: 3,
        roleLabel: "Constructor o método (orden libre)",
        hint: "En el compartimento inferior van el constructor privado (- Singleton()) y el método estático (+ obtenerInstancia()), en cualquier orden.",
      },
      {
        id: "obtener",
        pieceId: "obtener",
        accepts: ["ctorPrivado", "obtener"],
        kind: "member",
        x: 384,
        y: 198,
        w: 312,
        h: 46,
        stepNumber: 4,
        roleLabel: "Constructor o método (orden libre)",
        hint: "En el compartimento inferior van el constructor privado (- Singleton()) y el método estático (+ obtenerInstancia()), en cualquier orden.",
      },
    ],
    relations: [
      {
        id: "rel-cliente-singleton",
        kind: "association",
        label: "usa",
        paths: ["M 235 168 L 370 168"],
        badgeX: 302,
        badgeY: 168,
        hint: "El Cliente mantiene una referencia directa hacia Singleton al invocar su método de acceso.",
        explanation: "Es una asociación directa desde Cliente hacia Singleton para obtener la instancia única.",
      },
      {
        id: "rel-auto",
        kind: "association",
        label: "instancia",
        paths: ["M 710 109 L 765 109 L 765 62 L 710 62"],
        badgeX: 765,
        badgeY: 86,
        hint: "La clase guarda una referencia estática a un objeto de su mismo tipo.",
        explanation: "La autoasociación refleja que Singleton almacena una referencia a su propia instancia.",
      },
    ],
    pieces: [
      {
        id: "cliente",
        name: "Cliente",
        kind: "class",
        summary: "Pide la instancia única sin usar new.",
      },
      {
        id: "instancia",
        name: "- instancia: Singleton",
        kind: "member",
        attributes: [{ text: "- instancia: Singleton", isStatic: true }],
        summary: "Campo privado estático que guarda la instancia.",
      },
      {
        id: "ctorPrivado",
        name: "- Singleton()",
        kind: "member",
        methods: [{ text: "- Singleton()" }],
        summary: "Constructor privado que bloquea new desde afuera.",
      },
      {
        id: "obtener",
        name: "+ obtenerInstancia(): Singleton",
        kind: "member",
        methods: [{ text: "+ obtenerInstancia(): Singleton", isStatic: true }],
        summary: "Punto de acceso global estático.",
      },
      {
        id: "ctorPublico",
        name: "+ Singleton()",
        kind: "member",
        methods: [{ text: "+ Singleton()" }],
        summary: "Constructor público accesible por cualquier clase.",
        distractor: true,
        distractorReason: "Un constructor público (+) permitiría crear múltiples copias con new, rompiendo la instancia única de Singleton.",
      },
      {
        id: "instanciaPublica",
        name: "+ instancia: Singleton",
        kind: "member",
        attributes: [{ text: "+ instancia: Singleton", isStatic: true }],
        summary: "Atributo público expuesto directamente sin método de control.",
        distractor: true,
        distractorReason: "Exponer el atributo como público (+) rompe el encapsulamiento y no garantiza la inicialización diferida controlada.",
      },
    ],
    takeaway: "Singleton combina constructor privado (-), campo estático privado y método estático público obtenerInstancia() para asegurar una única instancia.",
  },
  {
    id: "factory",
    name: "Factory Method",
    spanishName: "Método Fábrica",
    family: "Creacional",
    subtitle: "Declara un método de creación en la clase base y deja que las subclases decidan qué producto instanciar.",
    viewBox: [900, 470],
    notes: [
      {
        id: "n-creador",
        x: 40,
        y: 18,
        w: 230,
        h: 58,
        lines: ["Producto p = crearProducto()", "p.hacerAlgo()"],
        anchorLine: "M 155 76 L 155 110",
      },
      {
        id: "n-creadorA",
        x: 20,
        y: 392,
        w: 258,
        h: 48,
        lines: ["return new ProductoConcretoA()"],
        anchorLine: "M 122 392 L 122 360",
      },
    ],
    slots: [
      {
        id: "creador",
        pieceId: "creador",
        kind: "class",
        x: 90,
        y: 110,
        w: 260,
        h: 108,
        stepNumber: 3,
        roleLabel: "Creador base",
        hint: "Declara el método fábrica abstracto que devuelve la interfaz Producto y lo usa en su lógica común.",
      },
      {
        id: "creadorA",
        pieceId: "creadorA",
        accepts: ["creadorA", "creadorB"],
        kind: "class",
        x: 20,
        y: 274,
        w: 205,
        h: 86,
        stepNumber: 4,
        roleLabel: "Creador concreto",
        hint: "Subclase concreta que sobrescribe crearProducto() para instanciar su variante (el orden entre A y B no importa).",
      },
      {
        id: "creadorB",
        pieceId: "creadorB",
        accepts: ["creadorA", "creadorB"],
        kind: "class",
        x: 245,
        y: 274,
        w: 205,
        h: 86,
        stepNumber: 4,
        roleLabel: "Creador concreto",
        hint: "Segunda subclase concreta que sobrescribe crearProducto() (el orden entre A y B no importa).",
      },
      {
        id: "producto",
        pieceId: "producto",
        kind: "class",
        x: 560,
        y: 110,
        w: 230,
        h: 108,
        stepNumber: 1,
        roleLabel: "Interfaz Producto",
        hint: "Define la interfaz común que el Creador y sus subclases saben manejar sin acoplarse a clases concretas.",
      },
      {
        id: "productoA",
        pieceId: "productoA",
        accepts: ["productoA", "productoB"],
        kind: "class",
        x: 490,
        y: 274,
        w: 180,
        h: 86,
        stepNumber: 2,
        roleLabel: "Producto concreto",
        hint: "Implementación concreta de la interfaz Producto.",
      },
      {
        id: "productoB",
        pieceId: "productoB",
        accepts: ["productoA", "productoB"],
        kind: "class",
        x: 695,
        y: 274,
        w: 180,
        h: 86,
        stepNumber: 2,
        roleLabel: "Producto concreto",
        hint: "Segunda implementación concreta de la interfaz Producto.",
      },
    ],
    relations: [
      {
        id: "rel-creador-producto",
        kind: "dependency",
        label: "usa",
        paths: ["M 350 164 L 560 164"],
        badgeX: 455,
        badgeY: 164,
        hint: "El Creador no almacena un Producto fijo: depende de la interfaz Producto devuelta por crearProducto().",
        explanation: "La relación entre Creador y Producto es una dependencia (línea punteada con flecha abierta): lo crea o utiliza como tipo de retorno.",
      },
      {
        id: "rel-creadores",
        kind: "inheritance",
        label: "hereda",
        paths: [
          "M 122 274 L 122 246 L 220 246 L 220 218",
          "M 347 274 L 347 246 L 220 246 L 220 218",
        ],
        badgeX: 220,
        badgeY: 246,
        hint: "CreadorConcretoA y CreadorConcretoB extienden a la clase base Creador.",
        explanation: "Los creadores concretos usan herencia (línea sólida con triángulo hueco) porque extienden a la clase Creador.",
      },
      {
        id: "rel-productos",
        kind: "implementation",
        label: "implementa",
        paths: [
          "M 580 274 L 580 246 L 675 246 L 675 218",
          "M 785 274 L 785 246 L 675 246 L 675 218",
        ],
        badgeX: 675,
        badgeY: 246,
        hint: "ProductoConcretoA y ProductoConcretoB cumplen el contrato de la interfaz Producto.",
        explanation: "Los productos concretos usan implementación (línea punteada con triángulo hueco) hacia la interfaz Producto.",
      },
    ],
    pieces: [
      {
        id: "creador",
        stereotype: "«abstract»",
        name: "Creador",
        kind: "class",
        methods: [
          { text: "+ algunaOperacion()" },
          { text: "+ crearProducto(): Producto", isAbstract: true },
        ],
        summary: "Clase base con la lógica principal y el método fábrica.",
      },
      {
        id: "creadorA",
        name: "CreadorConcretoA",
        kind: "class",
        methods: [{ text: "+ crearProducto(): Producto" }],
        summary: "Subclase que instancia ProductoConcretoA.",
      },
      {
        id: "creadorB",
        name: "CreadorConcretoB",
        kind: "class",
        methods: [{ text: "+ crearProducto(): Producto" }],
        summary: "Subclase que instancia ProductoConcretoB.",
      },
      {
        id: "producto",
        stereotype: "«interface»",
        name: "Producto",
        kind: "class",
        methods: [{ text: "+ hacerAlgo()" }],
        summary: "Interfaz común para todas las variantes de producto.",
      },
      {
        id: "productoA",
        name: "ProductoConcretoA",
        kind: "class",
        methods: [{ text: "+ hacerAlgo()" }],
        summary: "Primera variante concreta de Producto.",
      },
      {
        id: "productoB",
        name: "ProductoConcretoB",
        kind: "class",
        methods: [{ text: "+ hacerAlgo()" }],
        summary: "Segunda variante concreta de Producto.",
      },
      {
        id: "fabricaGlobal",
        name: "FabricaGlobal",
        kind: "class",
        methods: [{ text: "+ obtenerInstancia(): Producto", isStatic: true }],
        summary: "Acceso global único a un producto.",
        distractor: true,
        distractorReason: "FabricaGlobal imita a Singleton; Factory Method delega la creación a subclases mediante herencia, no a un único punto estático.",
      },
      {
        id: "adaptadorProd",
        name: "AdaptadorProducto",
        kind: "class",
        attributes: [{ text: "- servicio: Servicio" }],
        methods: [{ text: "+ hacerAlgo()" }],
        summary: "Envuelve un servicio con interfaz incompatible.",
        distractor: true,
        distractorReason: "AdaptadorProducto corresponde al patrón estructural Adapter, no a Factory Method.",
      },
    ],
    takeaway: "Factory Method separa la lógica del Creador de la instanciación concreta: las subclases heredan de Creador y sobrescriben crearProducto() devolviendo la interfaz Producto.",
  },
  {
    id: "abstract",
    name: "Abstract Factory",
    spanishName: "Fábrica Abstracta",
    family: "Creacional",
    subtitle: "Produce familias de objetos relacionados y consistentes sin acoplar al cliente con sus clases concretas.",
    viewBox: [980, 560],
    notes: [
      {
        id: "n-f2",
        x: 85,
        y: 492,
        w: 265,
        h: 48,
        lines: ["return new ProductoConcretoA2()"],
        anchorLine: "M 350 516 L 420 480",
      },
      {
        id: "n-cliente",
        x: 740,
        y: 365,
        w: 220,
        h: 56,
        lines: ["ProductoAbstractoA pa =", "  fabrica.crearProductoA()"],
        anchorLine: "M 850 365 L 850 330",
      },
    ],
    slots: [
      {
        id: "fabrica1",
        pieceId: "fabrica1",
        kind: "class",
        x: 420,
        y: 20,
        w: 255,
        h: 100,
        stepNumber: 4,
        roleLabel: "Fábrica concreta 1",
        hint: "Crea la familia de variante 1 (productos A1 y B1) arriba del diagrama.",
      },
      {
        id: "productoA1",
        pieceId: "productoA1",
        kind: "class",
        x: 20,
        y: 120,
        w: 165,
        h: 72,
        stepNumber: 2,
        roleLabel: "Producto A · variante 1",
        hint: "Implementación de ProductoAbstractoA perteneciente a la variante 1.",
      },
      {
        id: "productoB1",
        pieceId: "productoB1",
        kind: "class",
        x: 210,
        y: 120,
        w: 165,
        h: 72,
        stepNumber: 2,
        roleLabel: "Producto B · variante 1",
        hint: "Implementación de ProductoAbstractoB perteneciente a la variante 1.",
      },
      {
        id: "productoA",
        pieceId: "productoA",
        kind: "class",
        x: 20,
        y: 244,
        w: 165,
        h: 76,
        stepNumber: 1,
        roleLabel: "Producto abstracto A",
        hint: "Interfaz común para la primera línea de productos de la familia.",
      },
      {
        id: "productoB",
        pieceId: "productoB",
        kind: "class",
        x: 210,
        y: 244,
        w: 165,
        h: 76,
        stepNumber: 1,
        roleLabel: "Producto abstracto B",
        hint: "Interfaz común para la segunda línea de productos de la familia.",
      },
      {
        id: "fabricaAbstracta",
        pieceId: "fabricaAbstracta",
        kind: "class",
        x: 420,
        y: 222,
        w: 255,
        h: 108,
        stepNumber: 3,
        roleLabel: "Interfaz Fábrica Abstracta",
        hint: "Declara un método de creación por cada producto abstracto (A y B).",
      },
      {
        id: "cliente",
        pieceId: "cliente",
        kind: "class",
        x: 740,
        y: 222,
        w: 220,
        h: 108,
        stepNumber: 5,
        roleLabel: "Cliente",
        hint: "Recibe cualquier fábrica a través de FabricaAbstracta y solicita productos por sus interfaces.",
      },
      {
        id: "productoA2",
        pieceId: "productoA2",
        kind: "class",
        x: 20,
        y: 372,
        w: 165,
        h: 72,
        stepNumber: 2,
        roleLabel: "Producto A · variante 2",
        hint: "Implementación de ProductoAbstractoA perteneciente a la variante 2.",
      },
      {
        id: "productoB2",
        pieceId: "productoB2",
        kind: "class",
        x: 210,
        y: 372,
        w: 165,
        h: 72,
        stepNumber: 2,
        roleLabel: "Producto B · variante 2",
        hint: "Implementación de ProductoAbstractoB perteneciente a la variante 2.",
      },
      {
        id: "fabrica2",
        pieceId: "fabrica2",
        kind: "class",
        x: 420,
        y: 420,
        w: 255,
        h: 100,
        stepNumber: 4,
        roleLabel: "Fábrica concreta 2",
        hint: "Va abajo junto a la nota que instancia ProductoConcretoA2.",
      },
    ],
    relations: [
      {
        id: "rel-f1-crea",
        kind: "dependency",
        label: "crea var. 1",
        paths: [
          "M 420 55 L 102 55 L 102 120",
          "M 420 55 L 292 55 L 292 120",
        ],
        badgeX: 250,
        badgeY: 55,
        hint: "FabricaConcreta1 instancia directamente los productos concretos de la variante 1.",
        explanation: "Instanciar productos concretos desde una fábrica es una dependencia (línea punteada con flecha abierta).",
      },
      {
        id: "rel-f2-crea",
        kind: "dependency",
        label: "crea var. 2",
        paths: [
          "M 420 470 L 102 470 L 102 444",
          "M 420 470 L 292 470 L 292 444",
        ],
        badgeX: 250,
        badgeY: 470,
        hint: "FabricaConcreta2 instancia exclusivamente los productos concretos de la variante 2.",
        explanation: "Las flechas de creación hacia ProductoConcretoA2 y B2 son dependencias.",
      },
      {
        id: "rel-prod-impl",
        kind: "implementation",
        label: "implementan",
        paths: [
          "M 102 192 L 102 244",
          "M 292 192 L 292 244",
          "M 102 372 L 102 320",
          "M 292 372 L 292 320",
        ],
        badgeX: 197,
        badgeY: 216,
        hint: "Cada producto concreto cumple con la interfaz ProductoAbstractoA o ProductoAbstractoB.",
        explanation: "Los productos concretos implementan sus interfaces abstractas (punteada con triángulo hueco).",
      },
      {
        id: "rel-fab-impl",
        kind: "implementation",
        label: "implementan",
        paths: [
          "M 547 120 L 547 222",
          "M 547 420 L 547 330",
        ],
        badgeX: 547,
        badgeY: 171,
        hint: "FabricaConcreta1 y FabricaConcreta2 implementan la interfaz FabricaAbstracta.",
        explanation: "Las fábricas concretas implementan la interfaz FabricaAbstracta.",
      },
      {
        id: "rel-cliente-fab",
        kind: "association",
        label: "usa",
        paths: ["M 740 276 L 675 276"],
        badgeX: 708,
        badgeY: 276,
        hint: "El Cliente guarda una referencia a la interfaz FabricaAbstracta.",
        explanation: "El Cliente mantiene una asociación directa con FabricaAbstracta.",
      },
    ],
    pieces: [
      {
        id: "fabrica1",
        name: "FabricaConcreta1",
        kind: "class",
        methods: [
          { text: "+ crearProductoA(): ProductoAbstractoA" },
          { text: "+ crearProductoB(): ProductoAbstractoB" },
        ],
        summary: "Fábrica que produce la variante 1 de toda la familia.",
      },
      {
        id: "fabrica2",
        name: "FabricaConcreta2",
        kind: "class",
        methods: [
          { text: "+ crearProductoA(): ProductoAbstractoA" },
          { text: "+ crearProductoB(): ProductoAbstractoB" },
        ],
        summary: "Fábrica que produce la variante 2 de toda la familia.",
      },
      {
        id: "fabricaAbstracta",
        stereotype: "«interface»",
        name: "FabricaAbstracta",
        kind: "class",
        methods: [
          { text: "+ crearProductoA(): ProductoAbstractoA" },
          { text: "+ crearProductoB(): ProductoAbstractoB" },
        ],
        summary: "Interfaz con métodos para crear cada producto de la familia.",
      },
      {
        id: "productoA",
        stereotype: "«interface»",
        name: "ProductoAbstractoA",
        kind: "class",
        summary: "Interfaz para el tipo de producto A.",
      },
      {
        id: "productoB",
        stereotype: "«interface»",
        name: "ProductoAbstractoB",
        kind: "class",
        summary: "Interfaz para el tipo de producto B.",
      },
      {
        id: "productoA1",
        name: "ProductoConcretoA1",
        kind: "class",
        summary: "Producto A en variante 1.",
      },
      {
        id: "productoB1",
        name: "ProductoConcretoB1",
        kind: "class",
        summary: "Producto B en variante 1.",
      },
      {
        id: "productoA2",
        name: "ProductoConcretoA2",
        kind: "class",
        summary: "Producto A en variante 2.",
      },
      {
        id: "productoB2",
        name: "ProductoConcretoB2",
        kind: "class",
        summary: "Producto B en variante 2.",
      },
      {
        id: "cliente",
        name: "Cliente",
        kind: "class",
        attributes: [{ text: "- fabrica: FabricaAbstracta" }],
        methods: [
          { text: "+ Cliente(f: FabricaAbstracta)" },
          { text: "+ algunaOperacion()" },
        ],
        summary: "Usa fábricas y productos únicamente mediante interfaces.",
      },
      {
        id: "instanciaUnica",
        name: "SingletonFabrica",
        kind: "class",
        attributes: [{ text: "- instancia: SingletonFabrica", isStatic: true }],
        methods: [{ text: "+ obtenerInstancia(): SingletonFabrica", isStatic: true }],
        summary: "Asegura una única instancia global de fábrica.",
        distractor: true,
        distractorReason: "SingletonFabrica corresponde al patrón Singleton; Abstract Factory no restringe la cantidad de instancias sino que abstrae familias enteras de productos.",
      },
      {
        id: "fachadaProductos",
        name: "FachadaProductos",
        kind: "class",
        methods: [{ text: "+ operacionSubsistema()" }],
        summary: "Simplifica llamadas a un subsistema existente.",
        distractor: true,
        distractorReason: "FachadaProductos pertenece al patrón estructural Facade, no a Abstract Factory.",
      },
    ],
    takeaway: "Abstract Factory garantiza compatibilidad entre variantes: cada fábrica concreta instancia toda una familia (A1+B1 o A2+B2), mientras Cliente solo conoce interfaces abstractas.",
  },
  {
    id: "adapter",
    name: "Adapter",
    spanishName: "Adaptador",
    family: "Estructural",
    subtitle: "Permite que objetos con interfaces incompatibles colaboren envolviendo y traduciendo las llamadas.",
    viewBox: [860, 420],
    notes: [
      {
        id: "n-adapter",
        x: 240,
        y: 342,
        w: 340,
        h: 58,
        lines: [
          "datosEsp = convertirFormato(datos)",
          "return adaptado.metodoServicio(datosEsp)",
        ],
        anchorLine: "M 412 342 L 412 310",
      },
    ],
    slots: [
      {
        id: "cliente",
        pieceId: "cliente",
        kind: "class",
        x: 35,
        y: 58,
        w: 175,
        h: 86,
        stepNumber: 1,
        roleLabel: "Cliente",
        hint: "Contiene la lógica existente y solo habla con objetos que cumplen InterfazCliente.",
      },
      {
        id: "interfazCliente",
        pieceId: "interfazCliente",
        kind: "class",
        x: 300,
        y: 40,
        w: 225,
        h: 104,
        stepNumber: 2,
        roleLabel: "Interfaz con el Cliente",
        hint: "Define el protocolo esperado por el Cliente, ubicado arriba al centro.",
      },
      {
        id: "adaptador",
        pieceId: "adaptador",
        kind: "class",
        x: 290,
        y: 204,
        w: 245,
        h: 106,
        stepNumber: 4,
        roleLabel: "Clase Adaptadora",
        hint: "Implementa InterfazCliente, envuelve al Servicio y traduce cada llamada.",
      },
      {
        id: "servicio",
        pieceId: "servicio",
        kind: "class",
        x: 620,
        y: 204,
        w: 215,
        h: 106,
        stepNumber: 3,
        roleLabel: "Servicio incompatible",
        hint: "Clase útil externa o heredada con una firma incompatible (metodoServicio).",
      },
    ],
    relations: [
      {
        id: "rel-cliente-interfaz",
        kind: "association",
        label: "usa",
        paths: ["M 210 98 L 300 98"],
        badgeX: 255,
        badgeY: 98,
        hint: "El Cliente se comunica directamente con la interfaz esperada.",
        explanation: "El Cliente mantiene una asociación directa con InterfazCliente.",
      },
      {
        id: "rel-adaptador-interfaz",
        kind: "implementation",
        label: "implementa",
        paths: ["M 412 204 L 412 144"],
        badgeX: 412,
        badgeY: 174,
        hint: "El Adaptador cumple con la interfaz que espera el Cliente.",
        explanation: "Adaptador implementa InterfazCliente (línea punteada con triángulo hueco).",
      },
      {
        id: "rel-adaptador-servicio",
        kind: "association",
        label: "envuelve",
        paths: ["M 535 257 L 620 257"],
        badgeX: 578,
        badgeY: 257,
        hint: "El adaptador de objetos guarda una referencia al Servicio para delegarle el trabajo.",
        explanation: "Adaptador conoce al Servicio por composición/asociación directa mediante su atributo adaptado.",
      },
    ],
    pieces: [
      {
        id: "cliente",
        name: "Cliente",
        kind: "class",
        summary: "Lógica del programa acoplada solo a InterfazCliente.",
      },
      {
        id: "interfazCliente",
        stereotype: "«interface»",
        name: "InterfazCliente",
        kind: "class",
        methods: [{ text: "+ metodo(datos)" }],
        summary: "Contrato que deben respetar las clases usadas por Cliente.",
      },
      {
        id: "adaptador",
        name: "Adaptador",
        kind: "class",
        attributes: [{ text: "- adaptado: Servicio" }],
        methods: [{ text: "+ metodo(datos)" }],
        summary: "Traduce metodo(datos) a metodoServicio(datosEspeciales).",
      },
      {
        id: "servicio",
        name: "Servicio",
        kind: "class",
        methods: [{ text: "+ metodoServicio(datosEspeciales)" }],
        summary: "Clase útil con interfaz incompatible.",
      },
      {
        id: "fachadaServicio",
        name: "FachadaServicio",
        kind: "class",
        methods: [{ text: "+ operacionSubsistema()" }],
        summary: "Ofrece un punto de entrada simplificado a varias clases.",
        distractor: true,
        distractorReason: "Fachada simplifica un subsistema completo creando una interfaz nueva; Adapter convierte una interfaz existente en otra esperada.",
      },
      {
        id: "creadorServicio",
        stereotype: "«abstract»",
        name: "CreadorServicio",
        kind: "class",
        methods: [{ text: "+ crearServicio(): Servicio" }],
        summary: "Delega la creación de objetos a subclases.",
        distractor: true,
        distractorReason: "CreadorServicio pertenece a Factory Method; Adapter resuelve incompatibilidad de interfaces, no instanciación.",
      },
    ],
    takeaway: "Adapter actúa como puente entre dos mundos: implementa la interfaz del Cliente y envuelve al Servicio incompatible para traducir parámetros y llamadas.",
  },
  {
    id: "composite",
    name: "Composite",
    spanishName: "Objeto compuesto",
    family: "Estructural",
    subtitle: "Compone objetos en estructuras de árbol para tratar de manera uniforme tanto hojas individuales como contenedores.",
    viewBox: [880, 470],
    notes: [
      {
        id: "n-hoja",
        x: 80,
        y: 392,
        w: 210,
        h: 52,
        lines: ["Realiza el trabajo básico", "sin delegar a hijos"],
        anchorLine: "M 185 392 L 185 360",
      },
      {
        id: "n-comp",
        x: 470,
        y: 392,
        w: 295,
        h: 52,
        lines: ["Delega el trabajo a cada hijo", "y combina los resultados"],
        anchorLine: "M 617 392 L 617 364",
      },
    ],
    slots: [
      {
        id: "cliente",
        pieceId: "cliente",
        kind: "class",
        x: 110,
        y: 22,
        w: 195,
        h: 72,
        stepNumber: 4,
        roleLabel: "Cliente",
        hint: "Trabaja indistintamente con hojas o compuestos a través de la interfaz Componente.",
      },
      {
        id: "componente",
        pieceId: "componente",
        kind: "class",
        x: 100,
        y: 138,
        w: 215,
        h: 92,
        stepNumber: 1,
        roleLabel: "Interfaz Componente",
        hint: "Declara las operaciones comunes (ejecutar) para elementos simples y compuestos.",
      },
      {
        id: "hoja",
        pieceId: "hoja",
        kind: "class",
        x: 90,
        y: 274,
        w: 190,
        h: 86,
        stepNumber: 2,
        roleLabel: "Hoja (elemento simple)",
        hint: "Elemento básico del árbol sin hijos, ubicado a la izquierda.",
      },
      {
        id: "compuesto",
        pieceId: "compuesto",
        kind: "class",
        x: 470,
        y: 238,
        w: 295,
        h: 126,
        stepNumber: 3,
        roleLabel: "Compuesto (contenedor)",
        hint: "Contenedor que almacena una colección de Componente[] y delega ejecutar() recursivamente.",
      },
    ],
    relations: [
      {
        id: "rel-cliente-comp",
        kind: "association",
        label: "usa",
        paths: ["M 207 94 L 207 138"],
        badgeX: 207,
        badgeY: 116,
        hint: "El Cliente solo conoce la interfaz Componente.",
        explanation: "El Cliente mantiene una asociación directa con la interfaz Componente.",
      },
      {
        id: "rel-implementan",
        kind: "implementation",
        label: "implementan",
        paths: [
          "M 185 274 L 185 252 L 207 252 L 207 230",
          "M 470 300 L 380 300 L 380 252 L 207 252 L 207 230",
        ],
        badgeX: 310,
        badgeY: 252,
        hint: "Tanto Hoja como Compuesto cumplen el mismo contrato de Componente.",
        explanation: "Hoja y Compuesto implementan la interfaz Componente (línea punteada con triángulo hueco).",
      },
      {
        id: "rel-agregacion",
        kind: "aggregation",
        label: "hijos 0..*",
        paths: ["M 617 238 L 617 184 L 315 184"],
        badgeX: 480,
        badgeY: 184,
        hint: "Compuesto contiene una lista de subelementos tipados como Componente (pueden ser hojas u otros compuestos).",
        explanation: "El rombo hueco en Compuesto indica agregación hacia Componente: el árbol se arma por recursión sin acoplarse a clases concretas.",
      },
    ],
    pieces: [
      {
        id: "cliente",
        name: "Cliente",
        kind: "class",
        summary: "Opera sobre todo el árbol usando la interfaz Componente.",
      },
      {
        id: "componente",
        stereotype: "«interface»",
        name: "Componente",
        kind: "class",
        methods: [{ text: "+ ejecutar()" }],
        summary: "Operación común para elementos simples y contenedores.",
      },
      {
        id: "hoja",
        name: "Hoja",
        kind: "class",
        methods: [{ text: "+ ejecutar()" }],
        summary: "Nodo terminal del árbol sin subelementos.",
      },
      {
        id: "compuesto",
        name: "Compuesto",
        kind: "class",
        attributes: [{ text: "- hijos: Componente[]" }],
        methods: [
          { text: "+ agregar(c: Componente)" },
          { text: "+ quitar(c: Componente)" },
          { text: "+ obtenerHijos(): Componente[]" },
          { text: "+ ejecutar()" },
        ],
        summary: "Contenedor con hijos[] que delega recursivamente.",
      },
      {
        id: "estrategiaArbol",
        stereotype: "«interface»",
        name: "Estrategia",
        kind: "class",
        methods: [{ text: "+ ejecutar(datos)" }],
        summary: "Interfaz para intercambiar algoritmos en tiempo de ejecución.",
        distractor: true,
        distractorReason: "Estrategia pertenece al patrón de comportamiento Strategy, no representa una jerarquía todo-parte en árbol.",
      },
      {
        id: "suscriptorNodo",
        name: "SuscriptorNodo",
        kind: "class",
        methods: [{ text: "+ actualizar(contexto)" }],
        summary: "Reacciona ante notificaciones de cambio de estado.",
        distractor: true,
        distractorReason: "SuscriptorNodo corresponde a Observer (publicación-suscripción), no a Composite.",
      },
    ],
    takeaway: "La clave de Composite es doble: Hoja y Compuesto implementan Componente, y Compuesto agrega una lista de Componente[] para formar árboles recursivos.",
  },
  {
    id: "facade",
    name: "Facade",
    spanishName: "Fachada",
    family: "Estructural",
    subtitle: "Ofrece una interfaz simple y unificada frente a un subsistema complejo con muchas clases interdependientes.",
    viewBox: [880, 440],
    groups: [
      {
        id: "subsistema-box",
        kind: "subsystem",
        label: "Subsistema Complejo",
        x: 240,
        y: 232,
        w: 600,
        h: 176,
      },
    ],
    slots: [
      {
        id: "cliente",
        pieceId: "cliente",
        kind: "class",
        x: 30,
        y: 66,
        w: 165,
        h: 82,
        stepNumber: 4,
        roleLabel: "Cliente",
        hint: "Invoca la fachada en lugar de manipular directamente decenas de clases del subsistema.",
      },
      {
        id: "fachada",
        pieceId: "fachada",
        kind: "class",
        x: 265,
        y: 38,
        w: 245,
        h: 124,
        stepNumber: 1,
        roleLabel: "Fachada principal",
        hint: "Centraliza las llamadas necesarias al subsistema y expone operaciones simples.",
      },
      {
        id: "fachadaAdicional",
        pieceId: "fachadaAdicional",
        kind: "class",
        x: 595,
        y: 48,
        w: 235,
        h: 104,
        stepNumber: 2,
        roleLabel: "Fachada adicional",
        hint: "Evita que la fachada principal crezca demasiado separando funcionalidades secundarias.",
      },
      {
        id: "subsistemaA",
        pieceId: "subsistemaA",
        accepts: ["subsistemaA", "subsistemaB"],
        kind: "class",
        x: 280,
        y: 284,
        w: 225,
        h: 96,
        stepNumber: 3,
        roleLabel: "Clase del subsistema",
        hint: "Clase interna del subsistema que trabaja sin saber que existe una fachada.",
      },
      {
        id: "subsistemaB",
        pieceId: "subsistemaB",
        accepts: ["subsistemaA", "subsistemaB"],
        kind: "class",
        x: 575,
        y: 284,
        w: 225,
        h: 96,
        stepNumber: 3,
        roleLabel: "Clase del subsistema",
        hint: "Otra clase interna del subsistema compleja para el cliente directo.",
      },
    ],
    relations: [
      {
        id: "rel-cliente-fachada",
        kind: "association",
        label: "usa",
        paths: ["M 195 104 L 265 104"],
        badgeX: 230,
        badgeY: 104,
        hint: "El Cliente apunta directamente a la Fachada principal.",
        explanation: "Cliente mantiene una asociación con Fachada para no depender del subsistema.",
      },
      {
        id: "rel-fachada-adicional",
        kind: "association",
        label: "opcional",
        paths: ["M 510 100 L 595 100"],
        badgeX: 552,
        badgeY: 100,
        hint: "La Fachada puede mantener una referencia a una FachadaAdicional opcional.",
        explanation: "La asociación opcional conecta Fachada con FachadaAdicional.",
      },
      {
        id: "rel-fachada-sub",
        kind: "dependency",
        label: "coordina",
        paths: [
          "M 387 162 L 387 284",
          "M 435 162 L 435 212 L 640 212 L 640 284",
        ],
        badgeX: 387,
        badgeY: 212,
        hint: "Fachada conoce y orquesta las clases internas del subsistema.",
        explanation: "Fachada depende de las clases del subsistema para inicializarlas y coordinarlas en orden.",
      },
      {
        id: "rel-adicional-sub",
        kind: "dependency",
        label: "delega",
        paths: ["M 712 152 L 712 284"],
        badgeX: 712,
        badgeY: 212,
        hint: "La FachadaAdicional también colabora con partes específicas del subsistema.",
        explanation: "FachadaAdicional depende de las clases del subsistema que encapsula.",
      },
    ],
    pieces: [
      {
        id: "cliente",
        name: "Cliente",
        kind: "class",
        summary: "Consume operaciones simples sin conocer las clases internas.",
      },
      {
        id: "fachada",
        name: "Fachada",
        kind: "class",
        attributes: [
          { text: "- enlacesAlSubsistema" },
          { text: "- fachadaAdicionalOpcional" },
        ],
        methods: [{ text: "+ operacionSubsistema()" }],
        summary: "Punto de entrada simple que coordina al subsistema.",
      },
      {
        id: "fachadaAdicional",
        name: "FachadaAdicional",
        kind: "class",
        methods: [{ text: "+ otraOperacion()" }],
        summary: "Fachada auxiliar para evitar sobrecargar la principal.",
      },
      {
        id: "subsistemaA",
        name: "ClaseSubsistemaA",
        kind: "class",
        methods: [{ text: "+ inicializar()" }],
        summary: "Clase interna del subsistema complejo.",
      },
      {
        id: "subsistemaB",
        name: "ClaseSubsistemaB",
        kind: "class",
        methods: [{ text: "+ procesar()" }],
        summary: "Segunda clase interna del subsistema complejo.",
      },
      {
        id: "interfazSubsistema",
        stereotype: "«interface»",
        name: "InterfazCliente",
        kind: "class",
        methods: [{ text: "+ metodo(datos)" }],
        summary: "Contrato heredado que un adaptador debe imitar.",
        distractor: true,
        distractorReason: "InterfazCliente pertenece a Adapter; Facade define una interfaz nueva y más simple sin verse obligada a cumplir una interfaz heredada.",
      },
      {
        id: "creadorSubsistema",
        name: "CreadorSubsistema",
        kind: "class",
        methods: [{ text: "+ crearProducto()" }],
        summary: "Método fábrica para instanciar variantes.",
        distractor: true,
        distractorReason: "CreadorSubsistema pertenece a Factory Method; el objetivo de Facade es simplificar la interacción con un subsistema existente.",
      },
    ],
    takeaway: "Facade reduce el acoplamiento entre el Cliente y un Subsistema Complejo exponiendo solo las operaciones esenciales en Fachada (y opcionalmente FachadaAdicional).",
  },
  {
    id: "observer",
    name: "Observer",
    spanishName: "Observador",
    family: "Comportamiento",
    subtitle: "Define un mecanismo de suscripción para notificar automáticamente a múltiples objetos sobre eventos de un notificador.",
    viewBox: [900, 440],
    notes: [
      {
        id: "n-notif",
        x: 16,
        y: 80,
        w: 188,
        h: 68,
        lines: ["para cada s en suscriptores:", "  s.actualizar(this)"],
        anchorLine: "M 204 114 L 235 114",
      },
      {
        id: "n-reg",
        x: 390,
        y: 368,
        w: 230,
        h: 56,
        lines: ["s = new SuscriptorConcreto()", "notificador.suscribir(s)"],
        anchorLine: "M 505 368 L 505 316",
      },
    ],
    slots: [
      {
        id: "notificador",
        pieceId: "notificador",
        kind: "class",
        x: 235,
        y: 34,
        w: 265,
        h: 158,
        stepNumber: 1,
        roleLabel: "Notificador (Publisher)",
        hint: "Mantiene la lista de suscriptores y ofrece suscribir, desuscribir y notificarSuscriptores.",
      },
      {
        id: "suscriptor",
        pieceId: "suscriptor",
        kind: "class",
        x: 625,
        y: 54,
        w: 235,
        h: 104,
        stepNumber: 3,
        roleLabel: "Interfaz Suscriptora",
        hint: "Declara el método actualizar(contexto) para recibir las notificaciones.",
      },
      {
        id: "cliente",
        pieceId: "cliente",
        kind: "class",
        x: 270,
        y: 274,
        w: 195,
        h: 86,
        stepNumber: 6,
        roleLabel: "Cliente",
        hint: "Crea el notificador y los suscriptores por separado, y los registra mediante suscribir().",
      },
      {
        id: "suscriptorConcreto",
        pieceId: "suscriptorConcreto",
        kind: "class",
        x: 625,
        y: 262,
        w: 235,
        h: 108,
        stepNumber: 4,
        roleLabel: "Suscriptores concretos",
        hint: "Reaccionan ante cada actualización enviada por el Notificador.",
      },
    ],
    relations: [
      {
        id: "rel-notificador-suscriptor",
        kind: "aggregation",
        label: "suscriptores",
        paths: ["M 500 106 L 625 106"],
        badgeX: 562,
        badgeY: 106,
        hint: "El Notificador contiene una colección dinámica de objetos Suscriptor.",
        explanation: "La agregación (rombo hueco en Notificador) muestra que mantiene una lista de Suscriptor[] sin acoplarse a clases concretas.",
      },
      {
        id: "rel-impl",
        kind: "implementation",
        label: "implementa",
        paths: ["M 742 262 L 742 158"],
        badgeX: 742,
        badgeY: 210,
        hint: "Los suscriptores concretos implementan el método actualizar de la interfaz Suscriptor.",
        explanation: "SuscriptoresConcretos implementa la interfaz Suscriptor (línea punteada con triángulo hueco).",
      },
      {
        id: "rel-cliente-notificador",
        kind: "association",
        label: "registra",
        paths: ["M 367 274 L 367 192"],
        badgeX: 367,
        badgeY: 233,
        hint: "El Cliente llama a suscribir() sobre el Notificador.",
        explanation: "Asociación directa de Cliente hacia Notificador.",
      },
      {
        id: "rel-cliente-concreto",
        kind: "dependency",
        label: "crea",
        paths: ["M 465 316 L 625 316"],
        badgeX: 545,
        badgeY: 316,
        hint: "El Cliente instancia los suscriptores concretos antes de registrarlos.",
        explanation: "La nota muestra new SuscriptorConcreto(): es una dependencia desde Cliente.",
      },
    ],
    pieces: [
      {
        id: "notificador",
        name: "Notificador",
        kind: "class",
        attributes: [
          { text: "- suscriptores: Suscriptor[]" },
          { text: "- estadoPrincipal" },
        ],
        methods: [
          { text: "+ suscribir(s: Suscriptor)" },
          { text: "+ desuscribir(s: Suscriptor)" },
          { text: "+ notificarSuscriptores()" },
          { text: "+ logicaPrincipal()" },
        ],
        summary: "Gestiona suscripciones y avisa cuando cambia su estado.",
      },
      {
        id: "suscriptor",
        stereotype: "«interface»",
        name: "Suscriptor",
        kind: "class",
        methods: [{ text: "+ actualizar(contexto)" }],
        summary: "Contrato común de notificación para todos los oyentes.",
      },
      {
        id: "suscriptorConcreto",
        name: "SuscriptoresConcretos",
        kind: "class",
        methods: [{ text: "+ actualizar(contexto)" }],
        summary: "Ejecutan acciones específicas cuando llega un evento.",
      },
      {
        id: "cliente",
        name: "Cliente",
        kind: "class",
        summary: "Instancia y conecta suscriptores con el notificador.",
      },
      {
        id: "contextoEstrategia",
        name: "Contexto",
        kind: "class",
        attributes: [{ text: "- estrategia: Estrategia" }],
        methods: [{ text: "+ fijarEstrategia(e)" }],
        summary: "Guarda una única estrategia intercambiable.",
        distractor: true,
        distractorReason: "Contexto con fijarEstrategia() corresponde a Strategy; Observer usa una lista dinámica de suscriptores.",
      },
      {
        id: "fachadaEventos",
        name: "FachadaEventos",
        kind: "class",
        methods: [{ text: "+ operacionSubsistema()" }],
        summary: "Simplifica el acceso a un subsistema complejo.",
        distractor: true,
        distractorReason: "FachadaEventos pertenece a Facade, no implementa publicación-suscripción.",
      },
    ],
    takeaway: "Observer desacopla el emisor de los receptores: Notificador agrega una lista de Suscriptor y les avisa mediante actualizar(contexto) sin conocer sus clases concretas.",
  },
  {
    id: "strategy",
    name: "Strategy",
    spanishName: "Estrategia",
    family: "Comportamiento",
    subtitle: "Define una familia de algoritmos encapsulados en clases separadas e intercambiables en tiempo de ejecución.",
    viewBox: [900, 440],
    notes: [
      {
        id: "n-ctx",
        x: 16,
        y: 120,
        w: 188,
        h: 54,
        lines: ["estrategia.ejecutar(datos)"],
        anchorLine: "M 204 147 L 235 147",
      },
      {
        id: "n-cli",
        x: 235,
        y: 368,
        w: 265,
        h: 56,
        lines: ["contexto.fijarEstrategia(est)", "contexto.hacerAlgo()"],
        anchorLine: "M 367 368 L 367 346",
      },
    ],
    slots: [
      {
        id: "contexto",
        pieceId: "contexto",
        kind: "class",
        x: 235,
        y: 42,
        w: 265,
        h: 132,
        stepNumber: 1,
        roleLabel: "Contexto",
        hint: "Mantiene una referencia a una Estrategia y permite reemplazarla con fijarEstrategia().",
      },
      {
        id: "estrategia",
        pieceId: "estrategia",
        kind: "class",
        x: 625,
        y: 54,
        w: 235,
        h: 104,
        stepNumber: 2,
        roleLabel: "Interfaz Estrategia",
        hint: "Declara el método común ejecutar(datos) compartido por todos los algoritmos.",
      },
      {
        id: "cliente",
        pieceId: "cliente",
        kind: "class",
        x: 270,
        y: 260,
        w: 195,
        h: 86,
        stepNumber: 5,
        roleLabel: "Cliente",
        hint: "Elige una estrategia concreta en tiempo de ejecución y se la pasa al Contexto.",
      },
      {
        id: "estrategiasConcretas",
        pieceId: "estrategiasConcretas",
        kind: "class",
        x: 625,
        y: 256,
        w: 235,
        h: 108,
        stepNumber: 3,
        roleLabel: "Estrategias concretas",
        hint: "Implementan las distintas variantes del algoritmo detrás de Estrategia.",
      },
    ],
    relations: [
      {
        id: "rel-contexto-estrategia",
        kind: "aggregation",
        label: "delega",
        paths: ["M 500 106 L 625 106"],
        badgeX: 562,
        badgeY: 106,
        hint: "Contexto mantiene una referencia agregada hacia la interfaz Estrategia.",
        explanation: "Contexto tiene agregación (rombo hueco) con Estrategia: compone el algoritmo y delega ejecutar(datos) sin conocer la clase concreta.",
      },
      {
        id: "rel-impl",
        kind: "implementation",
        label: "implementa",
        paths: ["M 742 256 L 742 158"],
        badgeX: 742,
        badgeY: 207,
        hint: "Las estrategias concretas implementan la interfaz común Estrategia.",
        explanation: "EstrategiasConcretas implementa la interfaz Estrategia.",
      },
      {
        id: "rel-cliente-contexto",
        kind: "association",
        label: "configura",
        paths: ["M 367 260 L 367 174"],
        badgeX: 367,
        badgeY: 217,
        hint: "El Cliente interactúa directamente con Contexto llamando a fijarEstrategia() y hacerAlgo().",
        explanation: "Asociación directa de Cliente hacia Contexto.",
      },
      {
        id: "rel-cliente-concreto",
        kind: "dependency",
        label: "crea",
        paths: ["M 465 304 L 625 304"],
        badgeX: 545,
        badgeY: 304,
        hint: "El Cliente instancia la estrategia concreta adecuada para cada situación.",
        explanation: "El Cliente crea el algoritmo concreto y lo pasa al Contexto (dependencia).",
      },
    ],
    pieces: [
      {
        id: "contexto",
        name: "Contexto",
        kind: "class",
        attributes: [{ text: "- estrategia: Estrategia" }],
        methods: [
          { text: "+ fijarEstrategia(e: Estrategia)" },
          { text: "+ hacerAlgo()" },
        ],
        summary: "Delega la ejecución del algoritmo a la estrategia activa.",
      },
      {
        id: "estrategia",
        stereotype: "«interface»",
        name: "Estrategia",
        kind: "class",
        methods: [{ text: "+ ejecutar(datos)" }],
        summary: "Interfaz común para todas las variantes del algoritmo.",
      },
      {
        id: "estrategiasConcretas",
        name: "EstrategiasConcretas",
        kind: "class",
        methods: [{ text: "+ ejecutar(datos)" }],
        summary: "Variantes concretas e intercambiables del algoritmo.",
      },
      {
        id: "cliente",
        name: "Cliente",
        kind: "class",
        summary: "Selecciona e inyecta la estrategia deseada en Contexto.",
      },
      {
        id: "notificadorEventos",
        name: "Notificador",
        kind: "class",
        attributes: [{ text: "- suscriptores: Suscriptor[]" }],
        methods: [{ text: "+ notificarSuscriptores()" }],
        summary: "Avisa a múltiples oyentes cuando ocurre un evento.",
        distractor: true,
        distractorReason: "Notificador pertenece a Observer (notificar a varios suscriptores); Strategy delega un algoritmo a una única estrategia activa.",
      },
      {
        id: "adaptadorAlgo",
        name: "AdaptadorAlgoritmo",
        kind: "class",
        attributes: [{ text: "- adaptado: Servicio" }],
        methods: [{ text: "+ ejecutar(datos)" }],
        summary: "Traduce llamadas entre interfaces incompatibles.",
        distractor: true,
        distractorReason: "AdaptadorAlgoritmo imita a Adapter; Strategy permite intercambiar variantes de un mismo algoritmo en tiempo de ejecución.",
      },
    ],
    takeaway: "Strategy reemplaza condicionales gigantes por composición: Contexto agrega una interfaz Estrategia y el Cliente inyecta la variante concreta mediante fijarEstrategia().",
  },
];

export type SlotCheckState = "empty" | "correct" | "incorrect";
export type RelationCheckState = "empty" | "correct" | "incorrect";

export type EvaluationResult = {
  complete: boolean;
  slotStates: Record<string, SlotCheckState>;
  relationStates: Record<string, RelationCheckState>;
  chipStates?: Record<string, "correct" | "incorrect">;
  correctSlots: number;
  totalSlots: number;
  correctRelations: number;
  totalRelations: number;
  feedback: string[];
};

export type HintTarget = {
  kind: "slot" | "relation" | "member-box";
  id: string;
  title: string;
  text: string;
};

export type MemberChip = {
  id: string;
  text: string;
  signature: string;
  memberKind: "attribute" | "method";
  isStatic?: boolean;
  isAbstract?: boolean;
};

export type MemberTargetBox = {
  id: string;
  name: string;
  stereotype?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  attributes: PieceMember[];
  methods: PieceMember[];
};

export function getPatternPuzzle(id: string): PatternPuzzle {
  return PATTERN_PUZZLES.find((puzzle) => puzzle.id === id) || PATTERN_PUZZLES[0];
}

export function availablePieces(puzzle: PatternPuzzle, mode: PatternGameMode): PieceCard[] {
  if (mode === "examen") return [...puzzle.pieces];
  return puzzle.pieces.filter((piece) => !piece.distractor);
}

export function shufflePieces<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Abstract Factory allows placing Variant 1 or Variant 2 on top/bottom and
 * Product line A or B on left/right in any order, as long as each row shares
 * the same variant and each column shares the same product line.
 */
function bestAbstractFactoryMapping(
  placedPieces: Record<string, string | undefined>,
): Record<string, string> {
  const candidates: Record<string, string>[] = [];
  for (const swapVariants of [false, true]) {
    const topV = swapVariants ? "2" : "1";
    const botV = swapVariants ? "1" : "2";
    for (const swapCols of [false, true]) {
      const leftC = swapCols ? "B" : "A";
      const rightC = swapCols ? "A" : "B";
      candidates.push({
        fabricaAbstracta: "fabricaAbstracta",
        cliente: "cliente",
        fabrica1: `fabrica${topV}`,
        fabrica2: `fabrica${botV}`,
        productoA: `producto${leftC}`,
        productoB: `producto${rightC}`,
        productoA1: `producto${leftC}${topV}`,
        productoB1: `producto${rightC}${topV}`,
        productoA2: `producto${leftC}${botV}`,
        productoB2: `producto${rightC}${botV}`,
      });
    }
  }
  let best = candidates[0];
  let bestScore = -1;
  for (const mapping of candidates) {
    let score = 0;
    for (const [slotId, expectedId] of Object.entries(mapping)) {
      if (placedPieces[slotId] === expectedId) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      best = mapping;
    }
  }
  return best;
}

export function evaluatePuzzle(
  puzzle: PatternPuzzle,
  mode: PatternGameMode,
  placedPieces: Record<string, string | undefined>,
  placedRelations: Record<string, UmlRelationKind | undefined>,
): EvaluationResult {
  const pieceMap = new Map(puzzle.pieces.map((piece) => [piece.id, piece]));
  const slotStates: Record<string, SlotCheckState> = {};
  const relationStates: Record<string, RelationCheckState> = {};
  const feedback: string[] = [];

  const abstractMapping =
    puzzle.id === "abstract" ? bestAbstractFactoryMapping(placedPieces) : null;

  let correctSlots = 0;
  let emptySlots = 0;

  for (const slot of puzzle.slots) {
    const placedId = Object.hasOwn(placedPieces, slot.id) ? placedPieces[slot.id] : undefined;
    if (!placedId) {
      slotStates[slot.id] = "empty";
      emptySlots++;
      continue;
    }
    const accepted = abstractMapping
      ? [abstractMapping[slot.id]]
      : slot.accepts || [slot.pieceId];
    if (accepted.includes(placedId)) {
      slotStates[slot.id] = "correct";
      correctSlots++;
    } else {
      slotStates[slot.id] = "incorrect";
      const piece = pieceMap.get(placedId);
      if (piece?.distractor && piece.distractorReason) {
        feedback.push(`${piece.name}: ${piece.distractorReason}`);
      } else if (puzzle.id === "singleton" && piece?.kind === "member") {
        feedback.push(
          `${piece.name}: en UML los atributos van en el compartimento superior (sobre la línea) y los métodos/constructores debajo, en cualquier orden.`,
        );
      } else if (puzzle.id === "abstract" && piece) {
        feedback.push(
          `${piece.name}: revisá que cada fila pertenezca a la misma variante (1 o 2) y cada columna a la misma línea de producto (A o B).`,
        );
      } else if (piece) {
        const locationLabel = mode === "examen" ? `el casillero ${slot.stepNumber}` : `"${slot.roleLabel}"`;
        feedback.push(`${piece.name} no corresponde a ${locationLabel}. Revisá su responsabilidad y sus miembros.`);
      }
    }
  }

  if (emptySlots > 0) {
    feedback.unshift(
      emptySlots === 1
        ? "Falta ubicar 1 pieza en el diagrama."
        : `Faltan ubicar ${emptySlots} piezas en el diagrama.`,
    );
  }

  const usesRelations = mode === "completo" || mode === "examen";
  let correctRelations = 0;
  const totalRelations = usesRelations ? puzzle.relations.length : 0;
  let emptyRelations = 0;

  if (usesRelations) {
    for (const relation of puzzle.relations) {
      const chosen = placedRelations[relation.id];
      if (!chosen) {
        relationStates[relation.id] = "empty";
        emptyRelations++;
      } else if (chosen === relation.kind) {
        relationStates[relation.id] = "correct";
        correctRelations++;
      } else {
        relationStates[relation.id] = "incorrect";
        const chosenLabel = RELATION_LABEL_MAP[chosen];
        feedback.push(`En la conexión "${relation.label || relation.id}": elegiste ${chosenLabel}, pero esa flecha no refleja el vínculo real. ${relation.explanation}`);
      }
    }
    if (emptyRelations > 0) {
      feedback.push(
        emptyRelations === 1
          ? "Falta elegir 1 relación UML (tocá el signo ? sobre la línea)."
          : `Faltan elegir ${emptyRelations} relaciones UML (tocá los signos ? sobre las líneas).`,
      );
    }
  }

  const complete =
    correctSlots === puzzle.slots.length &&
    (!usesRelations || correctRelations === puzzle.relations.length);

  return {
    complete,
    slotStates,
    relationStates,
    correctSlots,
    totalSlots: puzzle.slots.length,
    correctRelations,
    totalRelations,
    feedback,
  };
}

export function nextHintTarget(
  puzzle: PatternPuzzle,
  mode: PatternGameMode,
  placedPieces: Record<string, string | undefined>,
  placedRelations: Record<string, UmlRelationKind | undefined>,
): HintTarget | null {
  const abstractMapping =
    puzzle.id === "abstract" ? bestAbstractFactoryMapping(placedPieces) : null;
  for (const slot of puzzle.slots) {
    const placedId = Object.hasOwn(placedPieces, slot.id) ? placedPieces[slot.id] : undefined;
    const accepted = abstractMapping
      ? [abstractMapping[slot.id]]
      : slot.accepts || [slot.pieceId];
    if (!placedId || !accepted.includes(placedId)) {
      return {
        kind: "slot",
        id: slot.id,
        title: mode === "examen" ? `Casillero paso ${slot.stepNumber}` : slot.roleLabel,
        text: slot.hint,
      };
    }
  }
  if (mode === "completo" || mode === "examen") {
    for (const relation of puzzle.relations) {
      if (placedRelations[relation.id] !== relation.kind) {
        return {
          kind: "relation",
          id: relation.id,
          title: `Relación UML (${relation.label || "vínculo"})`,
          text: relation.hint,
        };
      }
    }
  }
  return null;
}

export function memberSignature(memberKind: "attribute" | "method", text: string): string {
  return `${memberKind}:${text.trim()}`;
}

export function memberTargets(puzzle: PatternPuzzle): MemberTargetBox[] {
  if (puzzle.id === "singleton") {
    return [
      {
        id: "cliente",
        name: "Cliente",
        x: 50,
        y: 120,
        w: 185,
        h: 95,
        attributes: [],
        methods: [],
      },
      {
        id: "singleton-box",
        name: "Singleton",
        x: 370,
        y: 40,
        w: 340,
        h: 215,
        attributes: [{ text: "- instancia: Singleton", isStatic: true }],
        methods: [
          { text: "- Singleton()" },
          { text: "+ obtenerInstancia(): Singleton", isStatic: true },
        ],
      },
    ];
  }
  const pieceMap = new Map(puzzle.pieces.map((p) => [p.id, p]));
  return puzzle.slots.map((slot) => {
    const canonical = pieceMap.get(slot.pieceId)!;
    return {
      id: slot.id,
      name: canonical.name,
      stereotype: canonical.stereotype,
      x: slot.x,
      y: slot.y,
      w: slot.w,
      h: slot.h,
      attributes: canonical.attributes || [],
      methods: canonical.methods || [],
    };
  });
}

export function extractMemberChips(puzzle: PatternPuzzle): MemberChip[] {
  const targets = memberTargets(puzzle);
  const chips: MemberChip[] = [];
  let idx = 0;
  for (const box of targets) {
    for (const attr of box.attributes) {
      chips.push({
        id: `${puzzle.id}-m-${idx++}`,
        text: attr.text,
        signature: memberSignature("attribute", attr.text),
        memberKind: "attribute",
        isStatic: attr.isStatic,
        isAbstract: attr.isAbstract,
      });
    }
    for (const method of box.methods) {
      chips.push({
        id: `${puzzle.id}-m-${idx++}`,
        text: method.text,
        signature: memberSignature("method", method.text),
        memberKind: "method",
        isStatic: method.isStatic,
        isAbstract: method.isAbstract,
      });
    }
  }
  return chips;
}

/**
 * Evaluates "miembros" mode where attributes and methods can be placed into
 * each class in ANY order, and identical method signatures across interfaces
 * and concrete classes are completely interchangeable.
 */
export function evaluateMembersPuzzle(
  puzzle: PatternPuzzle,
  placedMembers: Record<string, string[] | undefined>,
): EvaluationResult {
  const targets = memberTargets(puzzle);
  const allChips = extractMemberChips(puzzle);
  const chipMap = new Map(allChips.map((c) => [c.id, c]));
  const slotStates: Record<string, SlotCheckState> = {};
  const chipStates: Record<string, "correct" | "incorrect"> = {};
  const feedback: string[] = [];

  let correctChips = 0;
  let placedTotal = 0;

  for (const box of targets) {
    const expectedCounts = new Map<string, number>();
    for (const attr of box.attributes) {
      const sig = memberSignature("attribute", attr.text);
      expectedCounts.set(sig, (expectedCounts.get(sig) || 0) + 1);
    }
    for (const method of box.methods) {
      const sig = memberSignature("method", method.text);
      expectedCounts.set(sig, (expectedCounts.get(sig) || 0) + 1);
    }
    const expectedTotal = box.attributes.length + box.methods.length;
    const assignedIds = placedMembers[box.id] || [];
    placedTotal += assignedIds.length;

    const remaining = new Map(expectedCounts);
    let boxWrong = 0;
    let boxMatched = 0;

    for (const chipId of assignedIds) {
      const chip = chipMap.get(chipId);
      if (!chip) continue;
      const avail = remaining.get(chip.signature) || 0;
      if (avail > 0) {
        remaining.set(chip.signature, avail - 1);
        chipStates[chipId] = "correct";
        correctChips++;
        boxMatched++;
      } else {
        chipStates[chipId] = "incorrect";
        boxWrong++;
        feedback.push(`${chip.text} no pertenece a ${box.name}.`);
      }
    }

    if (expectedTotal === 0) {
      slotStates[box.id] = boxWrong === 0 ? "correct" : "incorrect";
    } else if (assignedIds.length === 0) {
      slotStates[box.id] = "empty";
    } else if (boxWrong === 0 && boxMatched === expectedTotal) {
      slotStates[box.id] = "correct";
    } else {
      slotStates[box.id] = "incorrect";
      if (boxWrong === 0 && boxMatched < expectedTotal) {
        const missing = expectedTotal - boxMatched;
        feedback.push(
          `A ${box.name} todavía le falta${missing === 1 ? "" : "n"} ${missing} miembro${missing === 1 ? "" : "s"}.`,
        );
      }
    }
  }

  const unplaced = allChips.length - placedTotal;
  if (unplaced > 0) {
    feedback.unshift(
      unplaced === 1
        ? "Queda 1 miembro en la bandeja sin asignar."
        : `Quedan ${unplaced} miembros en la bandeja sin asignar.`,
    );
  }

  const complete = correctChips === allChips.length && placedTotal === allChips.length;

  return {
    complete,
    slotStates,
    relationStates: {},
    chipStates,
    correctSlots: correctChips,
    totalSlots: allChips.length,
    correctRelations: 0,
    totalRelations: 0,
    feedback,
  };
}

export function nextMemberHintTarget(
  puzzle: PatternPuzzle,
  placedMembers: Record<string, string[] | undefined>,
): HintTarget | null {
  const targets = memberTargets(puzzle);
  const chipMap = new Map(extractMemberChips(puzzle).map((c) => [c.id, c]));

  // Pass 1: flag any misplaced member chip first so the user can move it out.
  for (const box of targets) {
    const counts = new Map<string, number>();
    for (const attr of box.attributes) {
      const sig = memberSignature("attribute", attr.text);
      counts.set(sig, (counts.get(sig) || 0) + 1);
    }
    for (const method of box.methods) {
      const sig = memberSignature("method", method.text);
      counts.set(sig, (counts.get(sig) || 0) + 1);
    }
    for (const chipId of placedMembers[box.id] || []) {
      const chip = chipMap.get(chipId);
      if (!chip) continue;
      const left = counts.get(chip.signature) || 0;
      if (left <= 0) {
        return {
          kind: "member-box",
          id: box.id,
          title: box.name,
          text: `Quitá "${chip.text}" de ${box.name}: esa responsabilidad corresponde a otro participante.`,
        };
      }
      counts.set(chip.signature, left - 1);
    }
  }

  // Pass 2: point to the next missing member.
  for (const box of targets) {
    const expected = new Map<string, string>();
    const counts = new Map<string, number>();
    for (const attr of box.attributes) {
      const sig = memberSignature("attribute", attr.text);
      expected.set(sig, attr.text);
      counts.set(sig, (counts.get(sig) || 0) + 1);
    }
    for (const method of box.methods) {
      const sig = memberSignature("method", method.text);
      expected.set(sig, method.text);
      counts.set(sig, (counts.get(sig) || 0) + 1);
    }
    for (const chipId of placedMembers[box.id] || []) {
      const chip = chipMap.get(chipId);
      if (!chip) continue;
      counts.set(chip.signature, (counts.get(chip.signature) || 0) - 1);
    }
    for (const [sig, left] of counts.entries()) {
      if (left > 0) {
        const sample = expected.get(sig)!;
        const kindLabel = sig.startsWith("attribute:") ? "el atributo" : "la operación";
        return {
          kind: "member-box",
          id: box.id,
          title: box.name,
          text: `${box.name} declara ${kindLabel} ${sample} (el orden dentro de la clase no importa).`,
        };
      }
    }
  }
  return null;
}

const VALID_PATTERN_IDS = new Set(PATTERN_PUZZLES.map((puzzle) => puzzle.id));

export const PATTERN_RECORD_SCHEMA = z.object({
  clases: z.boolean().default(false),
  miembros: z.boolean().default(false),
  completo: z.boolean().default(false),
  examen: z.boolean().default(false),
  bestAttempts: z.number().int().min(1).max(10000).optional(),
});

export const PATTERN_GAME_PROGRESS_SCHEMA = z.object({
  version: z.literal(1),
  solved: z.record(z.string().max(40), PATTERN_RECORD_SCHEMA),
});

export type PatternRecord = z.infer<typeof PATTERN_RECORD_SCHEMA>;
export type PatternGameProgress = z.infer<typeof PATTERN_GAME_PROGRESS_SCHEMA>;

export const emptyGameProgress = (): PatternGameProgress => ({
  version: 1,
  solved: {},
});

export function parseGameProgress(value: unknown): PatternGameProgress {
  const parsed = PATTERN_GAME_PROGRESS_SCHEMA.parse(value);
  return {
    version: 1,
    solved: Object.fromEntries(
      Object.entries(parsed.solved).filter(([id]) => VALID_PATTERN_IDS.has(id)),
    ),
  };
}

export function recordPatternWin(
  progress: PatternGameProgress,
  patternId: string,
  mode: PatternGameMode,
  attempts: number,
): PatternGameProgress {
  if (!VALID_PATTERN_IDS.has(patternId)) return progress;
  const previous = progress.solved[patternId] || {
    clases: false,
    miembros: false,
    completo: false,
    examen: false,
  };
  const safeAttempts = Math.max(1, Math.min(10000, Math.round(attempts)));
  const bestAttempts = previous.bestAttempts
    ? Math.min(previous.bestAttempts, safeAttempts)
    : safeAttempts;
  return {
    version: 1,
    solved: {
      ...progress.solved,
      [patternId]: {
        ...previous,
        [mode]: true,
        bestAttempts,
      },
    },
  };
}

export function gameCompletion(progress: PatternGameProgress) {
  let solvedPatterns = 0;
  let totalModesSolved = 0;
  for (const puzzle of PATTERN_PUZZLES) {
    const rec = progress.solved[puzzle.id];
    if (!rec) continue;
    const modes =
      Number(rec.clases) +
      Number(rec.miembros) +
      Number(rec.completo) +
      Number(rec.examen);
    if (modes > 0) solvedPatterns++;
    totalModesSolved += modes;
  }
  return {
    solvedPatterns,
    totalPatterns: PATTERN_PUZZLES.length,
    totalModesSolved,
    maxModes: PATTERN_PUZZLES.length * 4,
  };
}
