import math


# ---------------------------------------------------------
# Baseline civilian transportation model
#
# Values represent effective daily travel distances,
# rather than continuous movement speeds.
# ---------------------------------------------------------

TRAVEL_SPEEDS_KM_PER_DAY = {
    "road": 30.0,
    "sea": 120.0,
    "river": 40.0,
    "transfer": 30.0,
}


TRANSFER_PENALTY_DAYS = (
    3.0 / 24.0
)


# ---------------------------------------------------------
# Estimate transportation edge travel time
# ---------------------------------------------------------

def estimate_travel_time_days(
    distance_km,
    transport_mode,
):

    distance_km = float(
        distance_km
    )

    if (
        not math.isfinite(distance_km)
        or distance_km < 0
    ):
        raise ValueError(
            "Invalid transportation distance."
        )

    if (
        transport_mode
        not in TRAVEL_SPEEDS_KM_PER_DAY
    ):
        raise ValueError(
            f"Unknown transportation mode: "
            f"{transport_mode}"
        )

    speed = (
        TRAVEL_SPEEDS_KM_PER_DAY[
            transport_mode
        ]
    )

    travel_time = (
        distance_km / speed
    )

    if transport_mode == "transfer":

        travel_time += (
            TRANSFER_PENALTY_DAYS
        )

    return travel_time


# ---------------------------------------------------------
# Assign derived travel-time weights
# ---------------------------------------------------------

def assign_travel_time_weights(
    graph,
):

    weights = []

    for source, target, key, data in (
        graph.edges(
            keys=True,
            data=True,
        )
    ):

        travel_time = (
            estimate_travel_time_days(
                data["distance_km"],
                data.get("transport_mode"),
            )
        )

        weights.append(
            (
                source,
                target,
                key,
                travel_time,
            )
        )

    for source, target, key, travel_time in weights:

        graph.edges[
            source,
            target,
            key,
        ]["travel_time_days"] = travel_time

    return len(weights)