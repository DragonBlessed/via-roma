import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
} from "maplibre-gl";

import workerUrl from
  "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

import "maplibre-gl/dist/maplibre-gl.css";
import "./App.css";
import * as maplibregl from "maplibre-gl";

import type {
  ExpressionSpecification,
  FilterSpecification,
  LineLayerSpecification,
} from "maplibre-gl";

import {
  HISTORICAL_PERIODS,
} from "./data/historicalPeriods";

import {
  matchingHistoricalPeriods,
  parseConstructionPeriod,
} from "./utils/historicalPeriodMatching";

setWorkerUrl(workerUrl);


const API_BASE_URL =
  "http://127.0.0.1:8000";

const ROUTE_SOURCE_ID =
  "via-roma-route";

const ROUTE_LAYER_ID =
  "via-roma-route-line";

const NETWORK_SOURCE_ID =
  "via-roma-network";

const NETWORK_LAYER_ID =
  "via-roma-network-lines";

const HISTORICAL_PERIOD_LAYER_ID =
  "historical-period-highlight";

const HISTORICAL_PRIOR_LAYER_ID =
  "historical-period-prior";

const SELECTED_SEGMENT_SOURCE_ID =
  "via-roma-selected-segment";

const SELECTED_SEGMENT_LAYER_ID =
  "via-roma-selected-segment-line";

const SUGGESTED_PLACES_SOURCE_ID =
  "via-roma-suggested-places";

const SUGGESTED_PLACES_CIRCLE_LAYER_ID =
  "via-roma-suggested-place-circles";

const SUGGESTED_PLACES_LABEL_LAYER_ID =
  "via-roma-suggested-place-labels";

type HealthResponse = {
  status: string;

  graph: {
    nodes: number;
    edges: number;
    mapped_places: number;
    unique_place_nodes: number;
  };
};


type Place = {
  pleiades_id: number;
  name: string;
  graph_node_id: number;

  itinere_id:
  number | null;

  road_name:
  string | null;

  road_type:
  string | null;

  transport_mode:
  string | null;

  distance_to_network_km:
  number;

  longitude:
  number;

  latitude:
  number;
};

type SuggestedPlacesResponse = {
  count: number;
  results: Place[];
};

type PlaceSearchResponse = {
  query: string;
  count: number;
  results: Place[];
};


type RouteGeometry = {
  type: "LineString";
  coordinates: number[][];
};


type RouteSegment = {
  route_order: number;

  source_node: number;
  target_node: number;
  edge_key: number;

  itinere_id:
  number | null;

  road_name:
  string | null;

  road_type:
  string | null;

  transport_mode:
  string | null;

  distance_km:
  number;

  certainty:
  string | null;

  lower_date:
  number | string | null;

  upper_date:
  number | string | null;

  construction_period:
  string | null;

  coordinates:
  number[][];

  travel_time_days:
  number;
};

type SelectedSegment = {
  source:
  "route" | "network";

  route_order:
  number | null;

  itinere_id:
  number | null;

  road_name:
  string | null;

  road_type:
  string | null;

  transport_mode:
  string | null;

  distance_km:
  number;

  certainty:
  string | null;

  lower_date:
  number | string | null;

  upper_date:
  number | string | null;

  construction_period:
  string | null;
};

function isUnknownChronologyDate(
  value: number | string | null | undefined
): boolean {

  if (
    value === null ||
    value === ""
  ) {
    return true;
  }

  const numericValue =
    Number(value);

  if (
    Number.isNaN(
      numericValue
    )
  ) {
    return false;
  }

  return (
    numericValue === 0 ||
    numericValue === 9999
  );
}

const CHRONOLOGY_EVIDENCE = {
  explicit_range: { label: "Explicit date range", color: "#163b77" },
  partial_date: { label: "Partial explicit date evidence", color: "#1c6040" },
  construction_attribution_only: {
    label: "Construction attribution only",
    color: "#821951",
  },
  none: { label: "No usable chronology", color: "rgba(74, 80, 90, 0.45)" },
} as const;

type ChronologyEvidenceLevel =
  | "explicit_range"
  | "partial_date"
  | "construction_attribution_only"
  | "none";


function chronologyEvidenceLevel(
  lowerDate:
    number | string | null | undefined,
  upperDate:
    number | string | null | undefined,
  constructionPeriod:
    string | null | undefined
): ChronologyEvidenceLevel {

  const hasLower =
    !isUnknownChronologyDate(
      lowerDate
    );

  const hasUpper =
    !isUnknownChronologyDate(
      upperDate
    );

  const hasConstruction =
    typeof constructionPeriod ===
      "string" &&
    constructionPeriod
      .trim()
      .length > 0;

  if (
    hasLower &&
    hasUpper
  ) {
    return "explicit_range";
  }

  if (
    hasLower ||
    hasUpper
  ) {
    return "partial_date";
  }

  if (hasConstruction) {
    return (
      "construction_attribution_only"
    );
  }

  return "none";
}


function chronologyEvidenceLabel(
  lowerDate:
    number | string | null | undefined,
  upperDate:
    number | string | null | undefined,
  constructionPeriod:
    string | null | undefined
): string {

  const level =
    chronologyEvidenceLevel(
      lowerDate,
      upperDate,
      constructionPeriod
    );

  if (
    level === "explicit_range"
  ) {
    return "Explicit date range";
  }

  if (
    level === "partial_date"
  ) {
    return "Partial explicit date evidence";
  }

  if (
    level ===
      "construction_attribution_only"
  ) {
    return "Construction attribution only";
  }

  return "No usable chronology";
}


function formatChronologyDate(
  value: number | string | null
): string {

  if (
    isUnknownChronologyDate(
      value
    )
  ) {
    return "Unknown";
  }

  const numericValue =
    Number(value);

  if (
    Number.isNaN(
      numericValue
    )
  ) {
    return String(value);
  }

  if (numericValue < 0) {
    return `${Math.abs(
      numericValue
    )} BCE`;
  }

  return `${numericValue} CE`;
}


function formatChronologyRange(
  lowerDate: number | string | null,
  upperDate: number | string | null
): string {

  const lowerUnknown =
    isUnknownChronologyDate(
      lowerDate
    );

  const upperUnknown =
    isUnknownChronologyDate(
      upperDate
    );

  if (
    lowerUnknown &&
    upperUnknown
  ) {
    return "Not available";
  }

  if (
    !lowerUnknown &&
    upperUnknown
  ) {
    return (
      `From ${formatChronologyDate(
        lowerDate
      )}; end date unknown`
    );
  }

  if (
    lowerUnknown &&
    !upperUnknown
  ) {
    return (
      `Start date unknown; through ${formatChronologyDate(
        upperDate
      )}`
    );
  }

  return (
    `${formatChronologyDate(
      lowerDate
    )} → ${formatChronologyDate(
      upperDate
    )}`
  );
}

type RoutingMethod =
  | "distance"
  | "time";

type RouteResponse = {
  origin: Place;
  destination: Place;

  distance_km:
  number;

  segment_distance_km:
  number;

  node_count:
  number;

  edge_count:
  number;

  node_ids:
  number[];

  distance_by_mode_km:
  Record<string, number>;

  geometry:
  RouteGeometry;

  segments:
  RouteSegment[];

  routing_method:
  RoutingMethod;

  estimated_travel_time_days:
    number;

  travel_time_by_mode_days:
    Record<string, number>;
};


function App() {

  const mapContainer =
    useRef<HTMLDivElement | null>(
      null
    );

  const mapRef =
    useRef<MapLibreMap | null>(
      null
    );


  const originMarkerRef =
    useRef<Marker | null>(
      null
    );

  const destinationMarkerRef =
    useRef<Marker | null>(
      null
    );


  const [health, setHealth] =
    useState<HealthResponse | null>(
      null
    );

  const [apiError, setApiError] =
    useState<string | null>(
      null
    );


  const [originQuery, setOriginQuery] =
    useState("");

  const [
    destinationQuery,
    setDestinationQuery,
  ] = useState("");


  const [
    originResults,
    setOriginResults,
  ] = useState<Place[]>([]);

  const [
    destinationResults,
    setDestinationResults,
  ] = useState<Place[]>([]);

  const [
    suggestedPlaces,
    setSuggestedPlaces,
  ] = useState<Place[]>([]);

  const [
    originDropdownOpen,
    setOriginDropdownOpen,
  ] = useState(false);

  const [
    destinationDropdownOpen,
    setDestinationDropdownOpen,
  ] = useState(false);  

  const [
    selectedOrigin,
    setSelectedOrigin,
  ] = useState<Place | null>(
    null
  );

  const [
    selectedDestination,
    setSelectedDestination,
  ] = useState<Place | null>(
    null
  );


  const [
    route,
    setRoute,
  ] = useState<RouteResponse | null>(
    null
  );

  const [
    routeLoading,
    setRouteLoading,
  ] = useState(false);

  const [
    routeError,
    setRouteError,
  ] = useState<string | null>(
    null
  );

  const [
    networkVisible,
    setNetworkVisible,
  ] = useState(true);

  const [
    romanEmpireVisible,
    setRomanEmpireVisible,
  ] = useState(false);

  const [
    chronologyEvidenceVisible,
    setChronologyEvidenceVisible,
  ] = useState(false);

  const [
    selectedSegment,
    setSelectedSegment,
  ] = useState<SelectedSegment | null>(
    null
  );

  const [
  networkLoading,
  setNetworkLoading,
] = useState(true);

const [
  networkError,
  setNetworkError,
] = useState<string | null>(
  null
);

const [
  networkFeatureCount,
  setNetworkFeatureCount,
] = useState<number | null>(
  null
);

const [
  mapReady,
  setMapReady,
] = useState(false);

const [
  selectedHistoricalPeriodId,
  setSelectedHistoricalPeriodId,
] = useState<string>("");

const [
  routingMethod,
  setRoutingMethod,
] = useState<RoutingMethod>(
  "distance"
);

const selectedHistoricalPeriod =
  HISTORICAL_PERIODS.find(
    (period) =>
      period.id ===
      selectedHistoricalPeriodId
  ) ?? null;

  // -------------------------------------------------------
  // Map initialization
  // -------------------------------------------------------

  useEffect(() => {

    if (
      !mapContainer.current ||
      mapRef.current
    ) {
      return;
    }


    const map =
      new MapLibreMap({

        container:
          mapContainer.current,

        style:
          "/basemap/physical-style.json",

        center: [
          16.0,
          38.0,
        ],

        zoom: 3.2,

      });


    map.addControl(
      new NavigationControl(),
      "top-right"
    );

    map.on(
      "load",
      async () => {
        setMapReady(
          true
        );

        setNetworkLoading(
          true
        );

        setNetworkError(
          null
        );
        try {
          const response =
            await fetch(
              `${API_BASE_URL}/network`
            );

          if (!response.ok) {
            throw new Error(
              `Network request failed: HTTP ${response.status
              }`
            );
          }

          const networkData =
            await response.json();

          const chronologyNetworkData = {
            ...networkData,

            features:
              (
                networkData.features ??
                []
              ).map(
                (feature: any) => {

                  const properties =
                    feature.properties ??
                    {};


                  const matchingPeriods =
                    matchingHistoricalPeriods(
                      properties
                        .construction_period
                    );
                    const parsedConstructionPeriod =
                      parseConstructionPeriod(
                        properties.construction_period
                      );


                    const firstHistoricalPeriod =
                      HISTORICAL_PERIODS[0];


                    const beforeFirstHistoricalPeriod =
                      parsedConstructionPeriod !== null &&
                      parsedConstructionPeriod.endYear <
                        firstHistoricalPeriod.startYear;


                    const hasConstructionAttribution =
                      typeof properties
                        .construction_period ===
                        "string" &&
                      properties
                        .construction_period
                        .trim()
                        .length > 0;


                    const unparsedConstructionPeriod =
                      hasConstructionAttribution &&
                      parsedConstructionPeriod === null;

                  const matchingPeriodIds =
                    new Set(
                      matchingPeriods.map(
                        (period) =>
                          period.id
                      )
                    );


                  const historicalPeriodProperties =
                    Object.fromEntries(

                      HISTORICAL_PERIODS.map(
                        (period) => [

                          `historical_period_${period.id}`,

                          matchingPeriodIds.has(
                            period.id
                          ),

                        ]
                      )

                    );


                  return {
                    ...feature,

                    properties: {
                      ...properties,

                      chronology_evidence:
                        chronologyEvidenceLevel(
                          properties.lower_date,
                          properties.upper_date,
                          properties
                            .construction_period
                        ),

                      ...historicalPeriodProperties,
                      historical_period_before_first:
                        beforeFirstHistoricalPeriod,

                      historical_period_unparsed:
                        unparsedConstructionPeriod,
                    },
                  };
                }
              ),
          };

          setNetworkFeatureCount(
            chronologyNetworkData.feature_count ??
            chronologyNetworkData.features?.length ??
            0
          );

          console.log(
            "Transportation network loaded:",
            chronologyNetworkData.feature_count,
            "features"
          );

          if (
            !map.getSource(
              NETWORK_SOURCE_ID
            )
          ) {
            map.addSource(
              NETWORK_SOURCE_ID,
              {
                type: "geojson",
                data: chronologyNetworkData,
              }
            );
          }

          if (
            !map.getLayer(
              NETWORK_LAYER_ID
            )
          ) {
            const networkLayer:
              LineLayerSpecification = {
              id: NETWORK_LAYER_ID,

              type: "line" as const,

              source:
                NETWORK_SOURCE_ID,

              layout: {
                "line-join":
                  "round" as const,

                "line-cap":
                  "round" as const,
              },

              paint: {
                "line-color": [
                  "match",
                  [
                    "get",
                    "transport_mode",
                  ],

                  "sea",
                  "#3978a8",

                  "river",
                  "#4f8069",

                  "#866536",
                ],

                "line-width": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],

                  4,
                  0.7,

                  7,
                  1.4,

                  10,
                  2.5,
                ],

                "line-opacity":
                  0.75,
              },
            };

            /*
            * If the calculated route already exists by the
            * time /network finishes loading, insert the
            * transportation network underneath it.
            */
            if (
              map.getLayer(
                ROUTE_LAYER_ID
              )
            ) {
              map.addLayer(
                networkLayer,
                ROUTE_LAYER_ID
              );
            }
            else {
              map.addLayer(
                networkLayer
              );
            }
          }
          if (
            !map.getLayer(
              HISTORICAL_PERIOD_LAYER_ID
            )
          ) {

          if (
            !map.getLayer(
              HISTORICAL_PRIOR_LAYER_ID
            )
          ) {

            const historicalPriorLayer:
              LineLayerSpecification = {

              id:
                HISTORICAL_PRIOR_LAYER_ID,

              type:
                "line" as const,

              source:
                NETWORK_SOURCE_ID,

              layout: {
                visibility:
                  "none",

                "line-join":
                  "round" as const,

                "line-cap":
                  "round" as const,
              },

              paint: {

                "line-color":
                  "#9a6b32",

                "line-width": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],

                  4,
                  1.8,

                  7,
                  3,

                  10,
                  4.5,
                ],

                "line-opacity":
                  0.75,
              },
            };


            if (
              map.getLayer(
                ROUTE_LAYER_ID
              )
            ) {

              map.addLayer(
                historicalPriorLayer,
                ROUTE_LAYER_ID
              );

            }
            else {

              map.addLayer(
                historicalPriorLayer
              );

            }
          }

            const historicalPeriodLayer:
              LineLayerSpecification = {

              id:
                HISTORICAL_PERIOD_LAYER_ID,

              type:
                "line" as const,

              source:
                NETWORK_SOURCE_ID,

              layout: {
                visibility:
                  "none",

                "line-join":
                  "round" as const,

                "line-cap":
                  "round" as const,
              },

              paint: {

                "line-color":
                  "#e6a817",

                "line-width": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],

                  4,
                  2.5,

                  7,
                  4,

                  10,
                  6,
                ],

                "line-opacity":
                  0.95,
              },
            };


            /*
            * Historical-period evidence should sit
            * above the background transportation
            * network but below a calculated route.
            */
            if (
              map.getLayer(
                ROUTE_LAYER_ID
              )
            ) {

              map.addLayer(
                historicalPeriodLayer,
                ROUTE_LAYER_ID
              );

            }
            else {

              map.addLayer(
                historicalPeriodLayer
              );

            }
          }
          const inspectSegment = (
            event: maplibregl.MapMouseEvent
          ) => {

            let feature = null;

            let source:
              "route" | "network" =
              "network";


            // Prefer the calculated route when it
            // overlaps the background network.
            if (
              map.getLayer(
                ROUTE_LAYER_ID
              )
            ) {

              const routeFeatures =
                map.queryRenderedFeatures(
                  event.point,
                  {
                    layers: [
                      ROUTE_LAYER_ID,
                    ],
                  }
                );


              if (
                routeFeatures.length > 0
              ) {

                feature =
                  routeFeatures[0];

                source =
                  "route";

              }

            }


            if (
              !feature &&
              map.getLayer(
                NETWORK_LAYER_ID
              )
            ) {

              const networkFeatures =
                map.queryRenderedFeatures(
                  event.point,
                  {
                    layers: [
                      NETWORK_LAYER_ID,
                    ],
                  }
                );


              if (
                networkFeatures.length > 0
              ) {

                feature =
                  networkFeatures[0];

                source =
                  "network";

              }

            }


            if (!feature) {

              setSelectedSegment(
                null
              );

              return;

            }


            const properties =
              feature.properties ?? {};


            setSelectedSegment({
              source,

              route_order:
                source === "route" &&
                  properties.route_order != null
                  ? Number(
                    properties.route_order
                  )
                  : null,

              itinere_id:
                properties.itinere_id != null
                  ? Number(
                    properties.itinere_id
                  )
                  : null,

              road_name:
                properties.road_name ??
                null,

              road_type:
                properties.road_type ??
                null,

              transport_mode:
                properties.transport_mode ??
                null,

              distance_km:
                Number(
                  properties.distance_km ??
                  0
                ),

              certainty:
                properties.certainty ??
                null,

              lower_date:
                properties.lower_date ??
                null,

              upper_date:
                properties.upper_date ??
                null,

              construction_period:
                properties
                  .construction_period ??
                null,
            });


            const highlightFeature = {
              type:
                "Feature" as const,

              properties: {},

              geometry:
                feature.geometry,
            };


            const existingSource =
              map.getSource(
                SELECTED_SEGMENT_SOURCE_ID
              );


            if (existingSource) {

              (
                existingSource as
                maplibregl.GeoJSONSource
              ).setData(
                highlightFeature
              );

            }
            else {

              map.addSource(
                SELECTED_SEGMENT_SOURCE_ID,
                {
                  type:
                    "geojson",

                  data:
                    highlightFeature,
                }
              );


              map.addLayer(
                {
                  id:
                    SELECTED_SEGMENT_LAYER_ID,

                  type:
                    "line",

                  source:
                    SELECTED_SEGMENT_SOURCE_ID,

                  layout: {
                    "line-join":
                      "round",

                    "line-cap":
                      "round",
                  },

                  paint: {
                    "line-color":
                      "#f4c542",

                    "line-width":
                      7,

                    "line-opacity":
                      1,
                  },
                }
              );

            }

          };


          map.on(
            "click",
            inspectSegment
          );


          map.on(
            "mousemove",
            (event) => {

              let interactive =
                false;


              if (
                map.getLayer(
                  ROUTE_LAYER_ID
                )
              ) {

                interactive =
                  map.queryRenderedFeatures(
                    event.point,
                    {
                      layers: [
                        ROUTE_LAYER_ID,
                      ],
                    }
                  ).length > 0;

              }


              if (
                !interactive &&
                map.getLayer(
                  NETWORK_LAYER_ID
                )
              ) {

                interactive =
                  map.queryRenderedFeatures(
                    event.point,
                    {
                      layers: [
                        NETWORK_LAYER_ID,
                      ],
                    }
                  ).length > 0;

              }


              map.getCanvas().style.cursor =
                interactive
                  ? "pointer"
                  : "";

            }
          );
        }
        catch (error) {

          console.error(
            "Transportation network failed to load:",
            error
          );

          setNetworkError(
            error instanceof Error
              ? error.message
              : "Transportation network failed to load."
          );

        }
        finally {

          setNetworkLoading(
            false
          );

        }
      }
    );

    mapRef.current = map;


    mapRef.current =
      map;


    return () => {

      originMarkerRef.current
        ?.remove();

      destinationMarkerRef.current
        ?.remove();

      setMapReady(
        false
      );

      map.remove();

      mapRef.current =
        null;

    };

  }, []);

  useEffect(() => {

    const map = mapRef.current;

    if (!map || !mapReady) {
      return;
    }

    const visibility =
      romanEmpireVisible
        ? "visible"
        : "none";

    const layers = [
      "roman-empire-fill",
      "roman-empire-border",
    ];

    for (const layerId of layers) {

      if (map.getLayer(layerId)) {

        map.setLayoutProperty(
          layerId,
          "visibility",
          visibility
        );

      }

    }

  }, [
    romanEmpireVisible,
    mapReady,
  ]);

  // -------------------------------------------------------
  // Historical period evidence highlighting
  // -------------------------------------------------------

  useEffect(() => {

    const map =
      mapRef.current;


    if (
      !map ||
      !mapReady ||
      !map.getLayer(
        HISTORICAL_PERIOD_LAYER_ID
      ) ||
      !map.getLayer(
        HISTORICAL_PRIOR_LAYER_ID
      )
    ) {
      return;
    }


    if (
      !selectedHistoricalPeriodId
    ) {

      map.setLayoutProperty(
        HISTORICAL_PERIOD_LAYER_ID,
        "visibility",
        "none"
      );

      map.setLayoutProperty(
        HISTORICAL_PRIOR_LAYER_ID,
        "visibility",
        "none"
      );

      return;
    }


    const selectedIndex =
      HISTORICAL_PERIODS.findIndex(
        (period) =>
          period.id ===
          selectedHistoricalPeriodId
      );


    if (
      selectedIndex < 0
    ) {
      return;
    }


    const selectedPeriod =
      HISTORICAL_PERIODS[
        selectedIndex
      ];


    /*
    * Gold:
    * construction/formalization evidence
    * associated with the selected period.
    */
    const currentPeriodFilter:
      FilterSpecification = [

      "==",

      [
        "get",
        `historical_period_${selectedPeriod.id}`,
      ],

      true,

    ];


    map.setFilter(
      HISTORICAL_PERIOD_LAYER_ID,
      currentPeriodFilter
    );


    /*
    * Bronze:
    * evidence accumulated before the
    * selected period.
    *
    * This also includes parseable evidence
    * entirely before Via Roma's first
    * displayed period (264 BCE).
    */
    const previousPeriods =
      HISTORICAL_PERIODS.slice(
        0,
        selectedIndex
      );


    const priorExpressions:
      ExpressionSpecification[] = [

      [
        "==",
        [
          "get",
          "historical_period_before_first",
        ],
        true,
      ],

      ...previousPeriods.map(
        (period) => [

          "==",

          [
            "get",
            `historical_period_${period.id}`,
          ],

          true,

        ] as ExpressionSpecification
      ),

    ];


    const priorPeriodFilter:
      FilterSpecification = [

      "any",

      ...priorExpressions,

    ];


    map.setFilter(
      HISTORICAL_PRIOR_LAYER_ID,
      priorPeriodFilter
    );


    map.setLayoutProperty(
      HISTORICAL_PRIOR_LAYER_ID,
      "visibility",
      "visible"
    );


    map.setLayoutProperty(
      HISTORICAL_PERIOD_LAYER_ID,
      "visibility",
      "visible"
    );

  }, [
    selectedHistoricalPeriodId,
    mapReady,
    networkLoading,
  ]);

  // -------------------------------------------------------
  // Backend health check
  // -------------------------------------------------------

  useEffect(() => {

    async function checkBackend() {

      try {

        const response =
          await fetch(
            `${API_BASE_URL}/health`
          );


        if (!response.ok) {

          throw new Error(
            `HTTP ${response.status}`
          );

        }


        const data:
          HealthResponse =
          await response.json();


        setHealth(data);

      }
      catch (error) {

        setApiError(

          error instanceof Error

            ? error.message

            : "Unknown API error"

        );

      }

    }


    checkBackend();

  }, []);


  useEffect(() => {

    async function loadSuggestedPlaces() {

      try {

        const response =
          await fetch(
            `${API_BASE_URL}/places/suggestions?limit=8`
          );

        if (!response.ok) {

          throw new Error(
            `Suggested places failed: HTTP ${response.status}`
          );

        }

        const data:
          SuggestedPlacesResponse =
          await response.json();

        setSuggestedPlaces(
          data.results
        );

      }
      catch (error) {

        console.error(
          "Suggested places failed to load:",
          error
        );

      }

    }

    loadSuggestedPlaces();

  }, []);


  // -------------------------------------------------------
  // Suggested places map layer
  // -------------------------------------------------------

  useEffect(() => {

    const map =
      mapRef.current;


    if (
      !map ||
      !mapReady
    ) {

      return;

    }


    const placeData = {
      type:
        "FeatureCollection" as const,

      features:
        suggestedPlaces.map(
          (place) => ({
            type:
              "Feature" as const,

            properties: {
              name:
                place.name,

              pleiades_id:
                place.pleiades_id,
            },

            geometry: {
              type:
                "Point" as const,

              coordinates: [
                place.longitude,
                place.latitude,
              ],
            },
          })
        ),
    };


    const existingSource =
      map.getSource(
        SUGGESTED_PLACES_SOURCE_ID
      );


    if (existingSource) {

      (
        existingSource as
          maplibregl.GeoJSONSource
      ).setData(
        placeData
      );

      return;

    }


    map.addSource(
      SUGGESTED_PLACES_SOURCE_ID,
      {
        type:
          "geojson",

        data:
          placeData,
      }
    );


    map.addLayer({
      id:
        SUGGESTED_PLACES_CIRCLE_LAYER_ID,

      type:
        "circle",

      source:
        SUGGESTED_PLACES_SOURCE_ID,

      paint: {

        "circle-radius": [
          "interpolate",
          ["linear"],
          ["zoom"],

          3,
          5,

          6,
          8,

          9,
          11,
        ],

        "circle-color":
          "#000000",

        "circle-stroke-color":
          "#f5e6c8",

        "circle-stroke-width":
          2,

        "circle-opacity":
          0.95,
      },
    });


    map.addLayer({
      id:
        SUGGESTED_PLACES_LABEL_LAYER_ID,

      type:
        "symbol",

      source:
        SUGGESTED_PLACES_SOURCE_ID,

      layout: {

        "text-field": [
          "get",
          "name",
        ],

          "text-font": [
          "Arial",
          "sans-serif",
        ],

        "text-size": [
          "interpolate",
          ["linear"],
          ["zoom"],

          3,
          12,

          6,
          14,

          9,
          17,
        ],

        "text-offset": [
          0,
          1.15,
        ],

        "text-anchor":
          "top",

        "text-allow-overlap":
          false,

        "text-padding":
          3,
      },

      paint: {

        "text-color":
          "#2b2118",

        "text-halo-color":
          "#f5e6c8",

        "text-halo-width":
          1.5,
      },
    });

  }, [
    suggestedPlaces,
    mapReady,
  ]);


  // -------------------------------------------------------
  // Search helper
  // -------------------------------------------------------

  async function searchPlaces(
    query: string
  ): Promise<Place[]> {

    const trimmed =
      query.trim();


    if (
      trimmed.length < 2
    ) {

      return [];

    }


    const response =
      await fetch(

        `${API_BASE_URL}/places?query=${encodeURIComponent(
          trimmed
        )
        }&limit=8`

      );


    if (!response.ok) {

      throw new Error(

        `Place search failed: HTTP ${response.status
        }`

      );

    }


    const data:
      PlaceSearchResponse =
      await response.json();


    return data.results;

  }

  // -------------------------------------------------------
  // Origin search
  // -------------------------------------------------------

  useEffect(() => {

    if (!originDropdownOpen) {
      return;
    }


    const trimmed =
      originQuery.trim();


    // Empty field, or clicking an already-selected field:
    // show helpful starting places.
    if (
      trimmed.length === 0 ||
      (
        selectedOrigin &&
        originQuery === selectedOrigin.name
      )
    ) {

      setOriginResults(
        suggestedPlaces
      );

      return;

    }


    if (trimmed.length < 2) {

      setOriginResults([]);

      return;

    }


    const timeout =
      window.setTimeout(

        async () => {

          try {

            const results =
              await searchPlaces(
                originQuery
              );

            setOriginResults(
              results
            );

          }
          catch (error) {

            console.error(
              "Origin search failed:",
              error
            );

          }

        },

        250
      );


    return () => {

      window.clearTimeout(
        timeout
      );

    };

  }, [
    originQuery,
    originDropdownOpen,
    selectedOrigin,
    suggestedPlaces,
  ]);


  // -------------------------------------------------------
  // Destination search
  // -------------------------------------------------------

  useEffect(() => {

    if (!destinationDropdownOpen) {
      return;
    }


    const trimmed =
      destinationQuery.trim();


    if (
      trimmed.length === 0 ||
      (
        selectedDestination &&
        destinationQuery ===
          selectedDestination.name
      )
    ) {

      setDestinationResults(
        suggestedPlaces
      );

      return;

    }


    if (trimmed.length < 2) {

      setDestinationResults([]);

      return;

    }


    const timeout =
      window.setTimeout(

        async () => {

          try {

            const results =
              await searchPlaces(
                destinationQuery
              );

            setDestinationResults(
              results
            );

          }
          catch (error) {

            console.error(
              "Destination search failed:",
              error
            );

          }

        },

        250
      );


    return () => {

      window.clearTimeout(
        timeout
      );

    };

  }, [
    destinationQuery,
    destinationDropdownOpen,
    selectedDestination,
    suggestedPlaces,
  ]);


  // -------------------------------------------------------
  // Place selection
  // -------------------------------------------------------

  function chooseOrigin(
    place: Place
  ) {

    setSelectedOrigin(
      place
    );

    setOriginQuery(
      place.name
    );

    setOriginResults([]);

    setOriginDropdownOpen(
      false
    );

    clearRoute();

  }


  function chooseDestination(
    place: Place
  ) {

    setSelectedDestination(
      place
    );

    setDestinationQuery(
      place.name
    );

    setDestinationResults([]);

    setDestinationDropdownOpen(
      false
    );

    clearRoute();

  }


  function handleOriginChange(
    value: string
  ) {

    setOriginQuery(
      value
    );

    setSelectedOrigin(
      null
    );

    setOriginDropdownOpen(
      true
    );

    clearRoute();

  }


  function handleDestinationChange(
    value: string
  ) {

    setDestinationQuery(
      value
    );

    setSelectedDestination(
      null
    );

    setDestinationDropdownOpen(
      true
    );

    clearRoute();

  }

  // -------------------------------------------------------
  // Selected place markers
  // -------------------------------------------------------

  useEffect(() => {

    const map =
      mapRef.current;


    if (
      !map ||
      !mapReady
    ) {

      return;

    }


    originMarkerRef.current
      ?.remove();

    originMarkerRef.current =
      null;


    if (!selectedOrigin) {

      return;

    }


    const element =
      document.createElement(
        "div"
      );

    element.style.width =
      "18px";

    element.style.height =
      "18px";

    element.style.borderRadius =
      "50%";

    element.style.background =
      "#1d7a36";

    element.style.border =
      "3px solid #ffffff";

    element.style.boxShadow =
      "0 1px 5px rgba(0, 0, 0, 0.45)";


    originMarkerRef.current =
      new Marker({
        element,
        anchor:
          "center",
      })

        .setLngLat([
          selectedOrigin.longitude,
          selectedOrigin.latitude,
        ])

        .addTo(map);

  }, [
    selectedOrigin,
    mapReady,
  ]);


  useEffect(() => {

    const map =
      mapRef.current;


    if (
      !map ||
      !mapReady
    ) {

      return;

    }


    destinationMarkerRef.current
      ?.remove();

    destinationMarkerRef.current =
      null;


    if (!selectedDestination) {

      return;

    }


    const element =
      document.createElement(
        "div"
      );

    element.style.width =
      "18px";

    element.style.height =
      "18px";

    element.style.borderRadius =
      "50%";

    element.style.background =
      "#b32323";

    element.style.border =
      "3px solid #ffffff";

    element.style.boxShadow =
      "0 1px 5px rgba(0, 0, 0, 0.45)";


    destinationMarkerRef.current =
      new Marker({
        element,
        anchor:
          "center",
      })

        .setLngLat([
          selectedDestination.longitude,
          selectedDestination.latitude,
        ])

        .addTo(map);

  }, [
    selectedDestination,
    mapReady,
  ]);


  function kmToMiles(
    kilometers: number
  ) {
    return kilometers * 0.621371;
  }

  // -------------------------------------------------------
  // Clear existing map route
  // -------------------------------------------------------

  function clearRoute() {

    setRoute(null);

    setRouteError(null);

    setSelectedSegment(null);


    const map =
      mapRef.current;


    if (!map) {

      return;

    }


    if (
      map.getLayer(
        ROUTE_LAYER_ID
      )
    ) {

      map.removeLayer(
        ROUTE_LAYER_ID
      );

    }


    if (
      map.getSource(
        ROUTE_SOURCE_ID
      )
    ) {

      map.removeSource(
        ROUTE_SOURCE_ID
      );

    }

    if (
      map.getLayer(
        SELECTED_SEGMENT_LAYER_ID
      )
    ) {
      map.removeLayer(
        SELECTED_SEGMENT_LAYER_ID
      );
    }

    if (
      map.getSource(
        SELECTED_SEGMENT_SOURCE_ID
      )
    ) {
      map.removeSource(
        SELECTED_SEGMENT_SOURCE_ID
      );
    }
  }


  // -------------------------------------------------------
  // Draw route
  // -------------------------------------------------------

  function drawRoute(
    routeData: RouteResponse
  ) {

    const map =
      mapRef.current;


    if (!map) {

      return;

    }


    if (
      map.getLayer(
        ROUTE_LAYER_ID
      )
    ) {

      map.removeLayer(
        ROUTE_LAYER_ID
      );

    }


    if (
      map.getSource(
        ROUTE_SOURCE_ID
      )
    ) {

      map.removeSource(
        ROUTE_SOURCE_ID
      );

    }


    const routeFeatureCollection = {
      type:
        "FeatureCollection" as const,

      features:
        routeData.segments.map(
          (segment) => ({
            type:
              "Feature" as const,

            properties: {
              route_order:
                segment.route_order,

              itinere_id:
                segment.itinere_id,

              road_name:
                segment.road_name,

              road_type:
                segment.road_type,

              transport_mode:
                segment.transport_mode,

              distance_km:
                segment.distance_km,

              certainty:
                segment.certainty,

              lower_date:
                segment.lower_date,

              upper_date:
                segment.upper_date,

              construction_period:
                segment.construction_period,
            },

            geometry: {
              type:
                "LineString" as const,

              coordinates:
                segment.coordinates,
            },
          })
        ),
    };


    map.addSource(
      ROUTE_SOURCE_ID,
      {
        type: "geojson",
        data:
          routeFeatureCollection,
      }
    );


    const routeLayer:
      LineLayerSpecification = {

      id:
        ROUTE_LAYER_ID,

      type:
        "line" as const,

      source:
        ROUTE_SOURCE_ID,

      layout: {

        "line-join":
          "round" as const,

        "line-cap":
          "round" as const,

      },

      paint: {

        "line-color": [
          "match",
          [
            "get",
            "transport_mode",
          ],

          "road",
          "#b32323",

          "sea",
          "#3978a8",

          "river",
          "#4f8069",

          "transfer",
          "#f4c542",

          "#b32323",
        ],

        "line-width":
          5,

        "line-opacity":
          0.9,

      },

    };


    if (
      map.getLayer(
        SUGGESTED_PLACES_CIRCLE_LAYER_ID
      )
    ) {

      map.addLayer(
        routeLayer,
        SUGGESTED_PLACES_CIRCLE_LAYER_ID
      );

    }
    else {

      map.addLayer(
        routeLayer
      );

    }

    const coordinates =
      routeData
        .geometry
        .coordinates;


    if (
      coordinates.length > 0
    ) {

      const first =
        coordinates[0];


      const bounds =
        new LngLatBounds(

          [
            first[0],
            first[1],
          ],

          [
            first[0],
            first[1],
          ]

        );


      for (
        const coordinate
        of coordinates
      ) {

        bounds.extend([
          coordinate[0],
          coordinate[1],
        ]);

      }


      map.fitBounds(
        bounds,
        {
          padding: 80,
          duration: 1000,
        }
      );

    }

  }


  // -------------------------------------------------------
  // Route calculation
  // -------------------------------------------------------

  async function calculateRoute() {

    if (
      !selectedOrigin ||
      !selectedDestination
    ) {

      return;

    }

    clearRoute();


    setRouteLoading(
      true
    );

    setRouteError(
      null
    );


    try {

      const response =
        await fetch(

          `${API_BASE_URL}/route?origin=${selectedOrigin
            .pleiades_id
          }&destination=${selectedDestination
            .pleiades_id
          }&method=${routingMethod}`

        );


      if (!response.ok) {

        let message =
          `Route request failed: HTTP ${response.status
          }`;


        try {

          const errorData =
            await response.json();


          if (
            errorData.detail
          ) {

            message =
              String(
                errorData.detail
              );

          }

        }
        catch {

          // Keep default message.

        }


        throw new Error(
          message
        );

      }


      const routeData:
        RouteResponse =
        await response.json();


      setRoute(
        routeData
      );


      drawRoute(
        routeData
      );

    }
    catch (error) {

      setRouteError(

        error instanceof Error

          ? error.message

          : "Unable to calculate route."

      );

    }
    finally {

      setRouteLoading(
        false
      );

    }

  }

  function toggleNetwork() {
    const nextVisible =
      !networkVisible;

    setNetworkVisible(
      nextVisible
    );

    const map =
      mapRef.current;

    if (
      !map ||
      !map.getLayer(
        NETWORK_LAYER_ID
      )
    ) {
      return;
    }

    map.setLayoutProperty(
      NETWORK_LAYER_ID,
      "visibility",
      nextVisible
        ? "visible"
        : "none"
    );
  }


  function toggleChronologyEvidence() {
    const nextVisible =
      !chronologyEvidenceVisible;

    setChronologyEvidenceVisible(
      nextVisible
    );

    const map =
      mapRef.current;

    if (
      !map ||
      !map.getLayer(
        NETWORK_LAYER_ID
      )
    ) {
      return;
    }

    map.setPaintProperty(
      NETWORK_LAYER_ID,
      "line-color",
      nextVisible
        ? [
            "match",
            ["get", "chronology_evidence"],
            "explicit_range", CHRONOLOGY_EVIDENCE.explicit_range.color,
            "partial_date", CHRONOLOGY_EVIDENCE.partial_date.color,
            "construction_attribution_only",
            CHRONOLOGY_EVIDENCE.construction_attribution_only.color,
            CHRONOLOGY_EVIDENCE.none.color,
        ]
        : [
          "match",
          [
            "get",
            "transport_mode",
          ],

          "sea",
          "#3978a8",

          "river",
          "#4f8069",

          "#866536",
        ]
    );

    map.setPaintProperty(
      NETWORK_LAYER_ID,
      "line-opacity",
      nextVisible
        ? 1
        : 0.75
    );
  }


  return (

    <div className="app">


      <aside className="sidebar">


        <h1>
          Via Roma
        </h1>


        <p className="subtitle">
          Roman Transportation
          Network Explorer
        </p>


        <section className="route-panel">


          <h2>
            Route Planner
          </h2>

          <label className="network-toggle">

            <input
              type="checkbox"
              checked={
                networkVisible
              }
              onChange={
                toggleNetwork
              }
            />

            <span>
              Show transportation network
            </span>

          </label>

          <label className="network-toggle">
            <input
              type="checkbox"
              checked={romanEmpireVisible}
              onChange={(event) =>
                setRomanEmpireVisible(
                  event.target.checked
                )
              }
            />

            <span>
              Show Roman Empire (200 CE)
            </span>

          </label>

          {romanEmpireVisible && (
            <p className="basemap-note">
              Reconstructed imperial extent in
              200 CE. Independent of the selected
              historical period and routing calculations.
            </p>
          )}

          <label className="network-toggle">

            <input
              type="checkbox"
              checked={
                chronologyEvidenceVisible
              }
              disabled={
                networkLoading ||
                Boolean(networkError)
              }
              onChange={
                toggleChronologyEvidence
              }
            />

            <span>
              Color network by chronology evidence
            </span>

          </label>

          {chronologyEvidenceVisible && (
            <div className="chronology-legend">
              <strong>Chronology evidence</strong>
              <ul>
                {Object.entries(CHRONOLOGY_EVIDENCE).map(([key, { label, color }]) => (
                  <li key={key}>
                    <span
                      className="chronology-swatch"
                      style={{ color }}
                      aria-hidden="true"
                    />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {
            networkLoading &&
            (
              <div className="network-status">
                Loading transportation network...
              </div>
            )
          }

          {
            !networkLoading &&
            networkFeatureCount !== null &&
            (
              <div className="network-status">
                Network loaded:{" "}
                {networkFeatureCount.toLocaleString()}
                {" "}segments
              </div>
            )
          }

          {
            networkError &&
            (
              <div className="network-status network-status-error">
                {networkError}
              </div>
            )
          }

          <div
            style={{
              marginTop: "16px",
              marginBottom: "16px",
            }}
          >

            <label
              htmlFor="historical-period"
              style={{
                display: "block",
                fontWeight: 600,
                marginBottom: "6px",
              }}
            >
              Historical Context
            </label>


            <select
              id="historical-period"

              value={
                selectedHistoricalPeriodId
              }

              onChange={
                (event) =>
                  setSelectedHistoricalPeriodId(
                    event.target.value
                  )
              }

              style={{
                width: "100%",
                padding: "8px",
                borderRadius: "4px",
              }}
            >

              <option value="">
                No historical period selected
              </option>


              {
                HISTORICAL_PERIODS.map(
                  (period) => (

                    <option
                      key={
                        period.id
                      }

                      value={
                        period.id
                      }
                    >
                      {
                        period.shortName
                      }
                      {" — "}
                      {
                        period.displayRange
                      }
                    </option>

                  )
                )
              }

            </select>


            {
            selectedHistoricalPeriod &&
            (
              <div
                style={{
                  marginTop: "10px",
                  padding: "10px",
                  borderRadius: "6px",
                  background:
                    "rgba(255, 255, 255, 0.06)",
                  fontSize: "0.85rem",
                  lineHeight: 1.45,
                }}
              >

                <div
                  style={{
                    marginBottom: "6px",
                  }}
                >

                  <strong>
                    {
                      selectedHistoricalPeriod.name
                    }
                  </strong>

                  {" — "}

                  {
                    selectedHistoricalPeriod
                      .displayRange
                  }

                </div>


                <div
                  style={{
                    marginBottom: "8px",
                  }}
                >

                  {
                    selectedHistoricalPeriod
                      .description
                  }

                </div>


                <div
                  style={{
                    fontSize: "0.8rem",
                    opacity: 0.8,
                  }}
                >

                <div
                  style={{
                    marginTop: "8px",
                  }}
                >
                  <div>
                    <strong>
                      Gold:
                    </strong>{" "}
                    construction or formalization
                    evidence associated with the
                    selected period.
                  </div>

                  <div
                    style={{
                      marginTop: "4px",
                    }}
                  >
                    <strong>
                      Bronze:
                    </strong>{" "}
                    construction evidence associated
                    with earlier periods.
                  </div>

                  <div
                    style={{
                      marginTop: "8px",
                      opacity: 0.8,
                    }}
                  >
                    Highlighting represents cumulative
                    historical evidence. It does not
                    prove that every earlier route
                    remained operational throughout the
                    selected period.
                  </div>
                </div>

                </div>

              </div>
            )
          }

          </div>

          <div className="search-field">


            <label htmlFor="origin">
              Origin
            </label>


            <input

              id="origin"

              type="text"

              value={
                originQuery
              }

              placeholder="Search historical place..."

              autoComplete="off"

              onChange={(event) =>
                handleOriginChange(
                  event.target.value
                )
              }

            />


            {
              originDropdownOpen &&
              originResults.length > 0 &&
              (
                <div className="search-results">
                  {
                    (
                      originQuery.trim().length === 0 ||
                      (
                        selectedOrigin &&
                        originQuery === selectedOrigin.name
                      )
                    ) &&
                    (
                      <div className="search-results-heading">
                        Suggested Roman places
                      </div>
                    )
                  }
                  {
                    originResults.map(
                      (place) => (

                        <button

                          type="button"

                          className="search-result"

                          key={
                            place.pleiades_id
                          }

                          onClick={() =>
                            chooseOrigin(
                              place
                            )
                          }

                        >

                          <span className="place-name">

                            {
                              place.name
                            }

                          </span>


                          <span className="place-id">

                            Pleiades{" "}

                            {
                              place
                                .pleiades_id
                            }

                          </span>

                        </button>

                      )
                    )
                  }

                </div>
              )
            }


          </div>


          <div className="search-field">


            <label htmlFor="destination">
              Destination
            </label>


            <input

              id="destination"

              type="text"

              value={
                destinationQuery
              }

              placeholder="Search historical place..."

              autoComplete="off"

              onChange={(event) =>
                handleDestinationChange(
                  event.target.value
                )
              }

            />


            {
              destinationDropdownOpen &&
              destinationResults.length > 0 &&
              (
                <div className="search-results">
                  {
                    (
                      destinationQuery.trim().length === 0 ||
                      (
                        selectedDestination &&
                        destinationQuery ===
                          selectedDestination.name
                      )
                    ) &&
                    (
                      <div className="search-results-heading">
                        Suggested Roman places
                      </div>
                    )
                  }
                  {
                    destinationResults.map(
                      (place) => (

                        <button

                          type="button"

                          className="search-result"

                          key={
                            place.pleiades_id
                          }

                          onClick={() =>
                            chooseDestination(
                              place
                            )
                          }

                        >

                          <span className="place-name">

                            {
                              place.name
                            }

                          </span>


                          <span className="place-id">

                            Pleiades{" "}

                            {
                              place
                                .pleiades_id
                            }

                          </span>

                        </button>

                      )
                    )
                  }

                </div>
              )
            }


          </div>

          <div className="search-field">

            <label htmlFor="routing-method">
              Routing Method
            </label>

            <select
              id="routing-method"

              value={
                routingMethod
              }

              disabled={
                routeLoading
              }

              onChange={
                (event) => {

                  setRoutingMethod(
                    event.target.value as RoutingMethod
                  );

                  clearRoute();

                }
              }

              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "4px",
              }}
            >

              <option value="distance">
                Shortest Distance
              </option>

              <option value="time">
                Fastest Estimated Travel
              </option>

            </select>

          </div>


          {
            selectedOrigin &&
            selectedDestination &&
            (
              <div className="selection-summary">


                <strong>
                  Route selected
                </strong>


                <p>

                  {
                    selectedOrigin.name
                  }

                  {" → "}

                  {
                    selectedDestination
                      .name
                  }

                </p>


                <small>

                  {
                    selectedOrigin
                      .pleiades_id
                  }

                  {" → "}

                  {
                    selectedDestination
                      .pleiades_id
                  }

                </small>


              </div>
            )
          }

          <button
            className="route-button"
            type="button"
            disabled={!selectedOrigin || !selectedDestination || routeLoading}
            onClick={calculateRoute}
          >
            {routeLoading ? "Calculating..." : "Calculate Route"}
          </button>

          {(!selectedOrigin || !selectedDestination) && (
            <p className="route-button-hint">
              Select an origin and destination from the search results.
            </p>
          )}

          {
            routeError &&
            (
              <div className="route-error">

                {
                  routeError
                }

              </div>
            )
          }


          {
            route &&
            (
              <div className="route-summary">


                <h3>
                  Route Result
                </h3>


                <p className="route-title">

                  {
                    route.origin.name
                  }

                  {" → "}

                  {
                    route
                      .destination
                      .name
                  }

                </p>

                <p>

                  <strong>
                    Routing method:
                  </strong>{" "}

                  {
                    route.routing_method === "time"
                      ? "Fastest Estimated Travel"
                      : "Shortest Distance"
                  }

                </p>


                <p>

                  <strong>
                    Distance:
                  </strong>{" "}

                  {
                    route
                      .distance_km
                      .toFixed(2)
                  }{" "}

                  km /{" "}
                  {
                    kmToMiles(
                      route.distance_km
                    ).toFixed(2)
                  }{" "}
                  mi

                </p>


                <p>

                  <strong>
                    Nodes:
                  </strong>{" "}

                  {
                    route.node_count
                  }

                </p>

                <p>

                  <strong>
                    Estimated travel time:
                  </strong>{" "}

                  {
                    route
                      .estimated_travel_time_days
                      .toFixed(2)
                  }

                  {" "}days

                </p>


                <p>

                  <strong>
                    Segments:
                  </strong>{" "}

                  {
                    route.edge_count
                  }

                </p>


                {
                  Object.entries(
                    route
                      .distance_by_mode_km
                  ).map(
                    ([
                      mode,
                      distance,
                    ]) => (

                      <p key={mode}>

                        <strong>
                          {
                            mode
                          }:
                        </strong>{" "}

                        {
                          distance
                            .toFixed(2)
                        }{" "}

                        km /{" "}
                        {
                          kmToMiles(
                            distance
                          ).toFixed(2)
                        }{" "}
                        mi

                      </p>

                    )
                  )
                }

                <h4>
  Estimated Travel Time by Mode
</h4>

                {
                  Object.entries(
                    route.travel_time_by_mode_days
                  ).map(
                    ([mode, duration]) => (

                      <p key={mode}>

                        <strong>
                          {mode}:
                        </strong>{" "}

                        {
                          duration.toFixed(2)
                        }

                        {" "}days

                      </p>

                    )
                  )
                }

                <p className="chronology-note">
                  <small>

                    Travel times are simplified estimates
                    based on 30 km/day by road,
                    120 km/day by sea,
                    and 40 km/day by river.

                    {" "}

                    Transfer connectors include a
                    three-hour penalty per traversal.

                    {" "}

                    Estimates do not account for
                    seasonal weather, terrain,
                    river-current direction,
                    or transportation availability.

                  </small>
                </p>

              </div>
            )
          }

          {
            selectedSegment &&
            (
              <div className="segment-details">

                <h3>
                  Segment Details
                </h3>


                <p className="segment-source">

                  {
                    selectedSegment.source ===
                      "route"
                      ? "Calculated route"
                      : "Transportation network"
                  }

                </p>


                {
                  selectedSegment.road_name &&
                  (
                    <p>
                      <strong>
                        Name:
                      </strong>{" "}

                      {
                        selectedSegment
                          .road_name
                      }
                    </p>
                  )
                }


                {
                  selectedSegment.itinere_id !=
                  null &&
                  (
                    <p>
                      <strong>
                        Itiner-e ID:
                      </strong>{" "}

                      {
                        selectedSegment
                          .itinere_id
                      }
                    </p>
                  )
                }


                {
                  selectedSegment.road_type &&
                  (
                    <p>
                      <strong>
                        Type:
                      </strong>{" "}

                      {
                        selectedSegment
                          .road_type
                      }
                    </p>
                  )
                }


                {
                  selectedSegment
                    .transport_mode &&
                  (
                    <p>
                      <strong>
                        Mode:
                      </strong>{" "}

                      {
                        selectedSegment
                          .transport_mode
                      }
                    </p>
                  )
                }


                <p>
                  <strong>
                    Segment distance:
                  </strong>{" "}

                  {
                    selectedSegment
                      .distance_km
                      .toFixed(2)
                  }{" "}

                  km /{" "}
                  {
                    kmToMiles(
                      selectedSegment.distance_km
                    ).toFixed(2)
                  }{" "}
                  mi
                </p>


                {
                  selectedSegment.route_order !=
                  null &&
                  (
                    <p>
                      <strong>
                        Route segment:
                      </strong>{" "}

                      {
                        selectedSegment
                          .route_order
                      }
                    </p>
                  )
                }


                {
                  selectedSegment.certainty &&
                  (
                    <p>
                      <strong>
                        Certainty:
                      </strong>{" "}

                      {
                        selectedSegment
                          .certainty
                      }
                    </p>
                  )
                }

                {selectedSegment.construction_period && (
                  <>
                    <p>
                      <strong>Construction attribution:</strong>{" "}
                      {selectedSegment.construction_period}
                    </p>
                    {parseConstructionPeriod(selectedSegment.construction_period) === null && (
                      <p className="chronology-note">
                        <small>
                          This construction attribution is preserved from the source but is not
                          automatically assigned to a Via Roma historical period because its date
                          is ambiguous or unavailable.
                        </small>
                      </p>
                    )}
                  </>
                )}

                {
                  selectedSegment.itinere_id !=
                  null &&
                  (
                    <div className="chronology-details">

                      <p>
                        <strong>
                          Source chronology:
                        </strong>{" "}

                        {
                          formatChronologyRange(
                            selectedSegment.lower_date,
                            selectedSegment.upper_date
                          )
                        }
                      </p>

                      <p>
                        <strong>
                          Chronology evidence:
                        </strong>{" "}

                        {
                          chronologyEvidenceLabel(
                            selectedSegment.lower_date,
                            selectedSegment.upper_date,
                            selectedSegment
                              .construction_period
                          )
                        }
                      </p>

                      <p className="chronology-note">
                        <small>
                          Itiner-e chronology is shown as
                          source evidence and does not
                          represent the complete operational
                          lifespan of this route. Raw 0 and
                          9999 date values are displayed as
                          unknown rather than literal years.
                        </small>
                      </p>

                    </div>
                  )
                }

              </div>
            )
          }

        </section>


        <section className="status-panel">


          <h2>
            Backend
          </h2>


          {
            health &&
            (
              <>

                <p className="online">

                  API connected

                </p>


                <p>

                  Nodes:{" "}

                  {
                    health
                      .graph
                      .nodes
                      .toLocaleString()
                  }

                </p>


                <p>

                  Edges:{" "}

                  {
                    health
                      .graph
                      .edges
                      .toLocaleString()
                  }

                </p>


                <p>

                  Mapped places:{" "}

                  {
                    health
                      .graph
                      .mapped_places
                      .toLocaleString()
                  }

                </p>

              </>
            )
          }


          {
            apiError &&
            (
              <p className="offline">

                API connection failed:{" "}

                {
                  apiError
                }

              </p>
            )
          }


          {
            !health &&
            !apiError &&
            (
              <p>
                Connecting...
              </p>
            )
          }


        </section>


      </aside>


      <main

        ref={
          mapContainer
        }

        className="map"

      />


    </div>

  );

}


export default App;