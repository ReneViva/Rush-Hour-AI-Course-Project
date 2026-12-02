"""Rush Hour rules: board validation, state encoding, goal test and legal moves.

A state is a ``bytes`` object holding one anchor per vehicle: the column of a
horizontal vehicle's left cell or the row of a vertical vehicle's top cell.
Each vehicle stays in its own lane, so the anchor is all that can change.
"""

from dataclasses import dataclass

MIN_SIZE, MAX_SIZE = 4, 10
MIN_LENGTH, MAX_LENGTH = 2, 4
TARGET_ID = "X"
ANCHOR_BYTES = tuple(bytes((index,)) for index in range(MAX_SIZE))


def position_mask(cols, axis, lane, length, anchor):
    """Encode the cells a vehicle occupies as one integer bitmask."""
    if axis == "H":
        return ((1 << length) - 1) << (lane * cols + anchor)
    return sum(1 << ((anchor + offset) * cols + lane) for offset in range(length))


@dataclass(frozen=True, slots=True)
class Vehicle:
    id: str
    axis: str
    length: int
    lane: int


@dataclass(frozen=True, slots=True)
class Board:
    rows: int
    cols: int
    vehicles: tuple
    initial: bytes
    masks: tuple
    order: tuple
    target_index: int

    @classmethod
    def from_wire(cls, data):
        """Validate a board sent as JSON-compatible data and build its search model."""
        if not isinstance(data, dict):
            raise ValueError("Board must be an object.")
        rows, cols = data.get("rows"), data.get("cols")
        if any(type(size) is not int or not MIN_SIZE <= size <= MAX_SIZE for size in (rows, cols)):
            raise ValueError(f"Board rows and columns must each be between {MIN_SIZE} and {MAX_SIZE}.")
        entries = data.get("vehicles")
        if not isinstance(entries, list):
            raise ValueError("Board vehicles must be a list.")

        vehicles, anchors, masks = [], [], []
        ids = set()
        occupied = 0
        for entry in entries:
            if not isinstance(entry, dict):
                raise ValueError("Each vehicle must be an object.")
            identifier = entry.get("id")
            axis, length = entry.get("axis"), entry.get("length")
            row, col = entry.get("row"), entry.get("col")
            if not isinstance(identifier, str) or not identifier or identifier in ids:
                raise ValueError("Vehicle IDs must be nonempty and unique.")
            if axis not in ("H", "V"):
                raise ValueError(f"Vehicle {identifier} must have a horizontal or vertical axis.")
            if type(length) is not int or not MIN_LENGTH <= length <= MAX_LENGTH:
                raise ValueError(f"Vehicle {identifier} must have length 2, 3, or 4.")
            if identifier == TARGET_ID and axis != "H":
                raise ValueError("The target vehicle X must be horizontal.")
            if type(row) is not int or type(col) is not int:
                raise ValueError(f"Vehicle {identifier} must use integer coordinates.")

            lane, anchor = (row, col) if axis == "H" else (col, row)
            along, across = (cols, rows) if axis == "H" else (rows, cols)
            if not (0 <= lane < across and 0 <= anchor <= along - length):
                raise ValueError(f"Vehicle {identifier} extends beyond the board.")
            vehicle_masks = tuple(position_mask(cols, axis, lane, length, cell)
                                  for cell in range(along - length + 1))
            if occupied & vehicle_masks[anchor]:
                raise ValueError(f"Vehicle {identifier} overlaps another vehicle.")
            occupied |= vehicle_masks[anchor]
            ids.add(identifier)
            vehicles.append(Vehicle(identifier, axis, length, lane))
            anchors.append(anchor)
            masks.append(vehicle_masks)

        if TARGET_ID not in ids:
            raise ValueError("Place a horizontal target vehicle X before searching.")
        order = tuple(sorted(range(len(vehicles)), key=lambda index: vehicles[index].id))
        target_index = next(index for index in order if vehicles[index].id == TARGET_ID)
        return cls(rows, cols, tuple(vehicles), bytes(anchors), tuple(masks), order, target_index)

    def to_wire(self, anchors):
        """Return the board at ``anchors`` in the JSON shape the interface uses."""
        vehicles = []
        for vehicle, anchor in zip(self.vehicles, anchors):
            row, col = (vehicle.lane, anchor) if vehicle.axis == "H" else (anchor, vehicle.lane)
            vehicles.append({"id": vehicle.id, "row": row, "col": col,
                             "axis": vehicle.axis, "length": vehicle.length})
        return {"rows": self.rows, "cols": self.cols, "vehicles": vehicles}

    @property
    def target(self):
        return self.vehicles[self.target_index]

    def at_goal(self, anchors):
        """The goal is reached when X's rightmost cell touches the exit column."""
        return anchors[self.target_index] + self.target.length == self.cols

    def occupied(self, anchors):
        occupied = 0
        for mask, anchor in zip(self.masks, anchors):
            occupied |= mask[anchor]
        return occupied

    def corridor(self, anchors):
        """Bitmask of the cells between X and the exit."""
        start = anchors[self.target_index] + self.target.length
        return ((1 << (self.cols - start)) - 1) << (self.target.lane * self.cols + start)

    def blocker_indices(self, anchors):
        """Vehicles that occupy at least one corridor cell, in ID order."""
        corridor = self.corridor(anchors)
        return [index for index in self.order if self.masks[index][anchors[index]] & corridor]

    def blockers(self, anchors):
        return [self.vehicles[index].id for index in self.blocker_indices(anchors)]

    def successors(self, anchors):
        """Yield ``(state, vehicle_index, delta)`` for every legal slide.

        A slide of any distance along the vehicle's lane is one move.
        """
        occupied = self.occupied(anchors)
        for index in self.order:
            mask = self.masks[index]
            anchor = anchors[index]
            other_vehicles = occupied ^ mask[anchor]
            for direction in (-1, 1):
                destination = anchor + direction
                while 0 <= destination < len(mask) and not mask[destination] & other_vehicles:
                    successor = anchors[:index] + ANCHOR_BYTES[destination] + anchors[index + 1:]
                    yield successor, index, destination - anchor
                    destination += direction
