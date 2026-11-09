export type HistoricalPeriod = {
  id: string;
  name: string;
  shortName: string;

  // Negative values represent BCE.
  // Positive values represent CE.
  //
  // Via Roma does not interpret 0
  // as a historical year.
  startYear: number;
  endYear: number;

  displayRange: string;
  description: string;
};


export const HISTORICAL_PERIODS:
  HistoricalPeriod[] = [

  {
    id: "middle-republic",

    name:
      "Middle Republic",

    shortName:
      "Middle Republic",

    startYear:
      -264,

    endYear:
      -133,

    displayRange:
      "264–133 BCE",

    description:
      "Rome's Mediterranean expansion during the Punic Wars and the growth of its overseas provincial system.",
  },


  {
    id: "late-republic",

    name:
      "Late Republic",

    shortName:
      "Late Republic",

    startYear:
      -133,

    endYear:
      -27,

    displayRange:
      "133–27 BCE",

    description:
      "A period of expansion, political conflict, civil war, and the transformation of the Roman Republic into the Augustan Principate.",
  },


  {
    id: "early-empire",

    name:
      "Early Empire",

    shortName:
      "Early Empire",

    startYear:
      -27,

    endYear:
      96,

    displayRange:
      "27 BCE–96 CE",

    description:
      "The early Principate from Augustus through the Julio-Claudian and Flavian dynasties.",
  },


  {
    id: "high-empire",

    name:
      "High Empire",

    shortName:
      "High Empire",

    startYear:
      96,

    endYear:
      192,

    displayRange:
      "96–192 CE",

    description:
      "The imperial period from Nerva through Commodus, including the reigns of Trajan, Hadrian, Antoninus Pius, and Marcus Aurelius.",
  },


  {
    id: "severan-third-century",

    name:
      "Severan and Soldier-Emperor Era",

    shortName:
      "Severan / Third Century",

    startYear:
      193,

    endYear:
      284,

    displayRange:
      "193–284 CE",

    description:
      "The Severan dynasty followed by the politically fragmented soldier-emperor period of the third century.",
  },


  {
    id: "tetrarchic-constantinian",

    name:
      "Tetrarchic and Constantinian Late Empire",

    shortName:
      "Tetrarchic / Constantinian",

    startYear:
      284,

    endYear:
      395,

    displayRange:
      "284–395 CE",

    description:
      "The transformation of the Roman state beginning with Diocletian and the Tetrarchy, continuing through Constantine and the fourth-century empire.",
  },


  {
    id: "later-roman",

    name:
      "Later Roman and Early Byzantine World",

    shortName:
      "Later Roman",

    startYear:
      395,

    endYear:
      526,

    displayRange:
      "395–526 CE",

    description:
      "The post-Theodosian Roman world, including the end of western imperial government and the continued Roman Empire centered on Constantinople.",
  },


  {
    id: "justinianic",

    name:
      "Justinianic Age",

    shortName:
      "Justinianic",

    startYear:
      527,

    endYear:
      565,

    displayRange:
      "527–565 CE",

    description:
      "The reign of Justinian I, including major administrative reforms and the recovery of former Roman territories around the Mediterranean.",
  },

];


export const HISTORICAL_PERIOD_METHODOLOGY =
  "Historical periods highlight transportation segments " +
  "with construction or formalization evidence associated " +
  "with the selected period. Unhighlighted segments are not " +
  "necessarily absent from the historical transportation network.";