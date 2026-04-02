#!/usr/bin/env python3
from __future__ import annotations

import argparse
import csv
import math
import struct
import sys
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any


FIT_EPOCH = datetime(1989, 12, 31, tzinfo=timezone.utc)


BASE_TYPES: dict[int, dict[str, Any]] = {
    0x00: {"name": "enum", "fmt": "B", "size": 1, "invalid": 0xFF},
    0x01: {"name": "sint8", "fmt": "b", "size": 1, "invalid": 0x7F},
    0x02: {"name": "uint8", "fmt": "B", "size": 1, "invalid": 0xFF},
    0x83: {"name": "sint16", "fmt": "h", "size": 2, "invalid": 0x7FFF},
    0x84: {"name": "uint16", "fmt": "H", "size": 2, "invalid": 0xFFFF},
    0x85: {"name": "sint32", "fmt": "i", "size": 4, "invalid": 0x7FFFFFFF},
    0x86: {"name": "uint32", "fmt": "I", "size": 4, "invalid": 0xFFFFFFFF},
    0x07: {"name": "string", "fmt": None, "size": 1, "invalid": None},
    0x88: {"name": "float32", "fmt": "f", "size": 4, "invalid": 0xFFFFFFFF},
    0x89: {"name": "float64", "fmt": "d", "size": 8, "invalid": 0xFFFFFFFFFFFFFFFF},
    0x0A: {"name": "uint8z", "fmt": "B", "size": 1, "invalid": 0x00},
    0x8B: {"name": "uint16z", "fmt": "H", "size": 2, "invalid": 0x0000},
    0x8C: {"name": "uint32z", "fmt": "I", "size": 4, "invalid": 0x00000000},
    0x0D: {"name": "byte", "fmt": "B", "size": 1, "invalid": None},
    0x8E: {"name": "sint64", "fmt": "q", "size": 8, "invalid": 0x7FFFFFFFFFFFFFFF},
    0x8F: {"name": "uint64", "fmt": "Q", "size": 8, "invalid": 0xFFFFFFFFFFFFFFFF},
    0x90: {"name": "uint64z", "fmt": "Q", "size": 8, "invalid": 0x0000000000000000},
}


MANUFACTURERS = {
    1: "Garmin",
}

SPORTS = {
    0: "generic",
    1: "running",
    2: "cycling",
    3: "transition",
    4: "fitness_equipment",
    5: "swimming",
    6: "basketball",
    7: "soccer",
    8: "tennis",
    9: "american_football",
    10: "training",
    11: "walking",
    12: "cross_country_skiing",
    13: "alpine_skiing",
    14: "snowboarding",
    15: "rowing",
    16: "mountaineering",
    17: "hiking",
    18: "multisport",
    19: "paddling",
    20: "flying",
    21: "e_biking",
    25: "HIIT",
}

SUB_SPORTS = {
    0: "generic",
    1: "treadmill",
    2: "street",
    3: "trail",
    4: "track",
    5: "spin",
    6: "indoor_cycling",
    7: "road",
    8: "mountain",
    9: "downhill",
    10: "recumbent",
    11: "cyclocross",
    12: "hand_cycling",
    13: "track_cycling",
    14: "indoor_rowing",
    15: "elliptical",
    16: "stair_climbing",
    17: "lap_swimming",
    18: "open_water",
    19: "flexibility_training",
    20: "strength_training",
    21: "warm_up",
    22: "match",
    23: "exercise",
    24: "challenge",
    25: "indoor_skiing",
    26: "cardio_training",
    27: "indoor_walking",
    28: "e_bike_fitness",
    29: "bmx",
    30: "casual_walking",
    31: "speed_walking",
    32: "bike_to_run_transition",
    33: "run_to_bike_transition",
    34: "swim_to_bike_transition",
    35: "atv",
    36: "motocross",
    37: "backcountry",
    38: "resort",
    39: "rc_drone",
    40: "wingsuit",
    41: "whitewater",
    42: "skate_skiing",
    43: "yoga",
    44: "pilates",
    45: "indoor_running",
    46: "gravel_cycling",
    47: "e_bike_mountain",
    48: "commuting",
    49: "mixed_surface",
    50: "navigate",
    51: "track_me",
    52: "map",
    53: "single_gas_diving",
    54: "multi_gas_diving",
    55: "gauge_diving",
    56: "apnea_diving",
    57: "apnea_hunting",
    58: "virtual_activity",
    59: "obstacle",
    62: "breathing",
}

FILE_TYPES = {
    4: "activity",
}


PROFILE: dict[int, dict[str, Any]] = {
    0: {
        "name": "file_id",
        "fields": {
            0: {"name": "type", "enum": FILE_TYPES},
            1: {"name": "manufacturer", "enum": MANUFACTURERS},
            2: {"name": "product"},
            3: {"name": "serial_number"},
            4: {"name": "time_created", "type": "date_time"},
            8: {"name": "product_name"},
        },
    },
    12: {
        "name": "sport",
        "fields": {
            0: {"name": "sport", "enum": SPORTS},
            1: {"name": "sub_sport", "enum": SUB_SPORTS},
            3: {"name": "name"},
        },
    },
    18: {
        "name": "session",
        "fields": {
            253: {"name": "timestamp", "type": "date_time"},
            2: {"name": "start_time", "type": "date_time"},
            5: {"name": "sport", "enum": SPORTS},
            6: {"name": "sub_sport", "enum": SUB_SPORTS},
            7: {"name": "total_elapsed_time", "scale": 1000},
            8: {"name": "total_timer_time", "scale": 1000},
            9: {"name": "total_distance", "scale": 100},
            10: {"name": "total_cycles"},
            11: {"name": "total_calories"},
            14: {"name": "avg_speed", "scale": 1000},
            15: {"name": "max_speed", "scale": 1000},
            16: {"name": "avg_heart_rate"},
            17: {"name": "max_heart_rate"},
            18: {"name": "avg_cadence"},
            19: {"name": "max_cadence"},
            20: {"name": "avg_power"},
            21: {"name": "max_power"},
            22: {"name": "total_ascent"},
            23: {"name": "total_descent"},
            48: {"name": "total_anaerobic_training_effect", "scale": 10},
            49: {"name": "training_stress_score", "scale": 10},
            65: {"name": "avg_vertical_oscillation", "scale": 10},
            66: {"name": "avg_stance_time_percent", "scale": 100},
            67: {"name": "avg_stance_time", "scale": 10},
            70: {"name": "avg_step_length", "scale": 10},
            71: {"name": "total_work"},
            80: {"name": "enhanced_avg_speed", "scale": 1000},
            81: {"name": "enhanced_max_speed", "scale": 1000},
            89: {"name": "avg_respiration_rate", "scale": 100},
            90: {"name": "max_respiration_rate", "scale": 100},
            114: {"name": "avg_running_cadence"},
            115: {"name": "max_running_cadence"},
        },
    },
    19: {
        "name": "lap",
        "fields": {
            253: {"name": "timestamp", "type": "date_time"},
            2: {"name": "start_time", "type": "date_time"},
            7: {"name": "total_elapsed_time", "scale": 1000},
            8: {"name": "total_timer_time", "scale": 1000},
            9: {"name": "total_distance", "scale": 100},
            11: {"name": "total_calories"},
            13: {"name": "avg_speed", "scale": 1000},
            14: {"name": "max_speed", "scale": 1000},
            15: {"name": "avg_heart_rate"},
            16: {"name": "max_heart_rate"},
            17: {"name": "avg_cadence"},
            18: {"name": "max_cadence"},
            19: {"name": "avg_power"},
            20: {"name": "max_power"},
            32: {"name": "lap_trigger"},
        },
    },
    20: {
        "name": "record",
        "fields": {
            253: {"name": "timestamp", "type": "date_time"},
            0: {"name": "position_lat", "transform": "semicircles_to_degrees"},
            1: {"name": "position_long", "transform": "semicircles_to_degrees"},
            2: {"name": "altitude", "scale": 5, "offset": 500},
            3: {"name": "heart_rate"},
            4: {"name": "cadence"},
            5: {"name": "distance", "scale": 100},
            6: {"name": "speed", "scale": 1000},
            7: {"name": "power"},
            13: {"name": "temperature"},
            29: {"name": "accumulated_power"},
            39: {"name": "vertical_oscillation", "scale": 10},
            40: {"name": "stance_time_percent", "scale": 100},
            41: {"name": "stance_time", "scale": 10},
            42: {"name": "activity_type"},
            54: {"name": "fractional_cadence", "scale": 128},
            62: {"name": "enhanced_speed", "scale": 1000},
            73: {"name": "respiration_rate", "scale": 100},
            78: {"name": "enhanced_altitude", "scale": 5, "offset": 500},
            83: {"name": "active_time", "scale": 1000},
            87: {"name": "vertical_speed", "scale": 1000},
        },
    },
    21: {
        "name": "event",
        "fields": {
            253: {"name": "timestamp", "type": "date_time"},
            0: {"name": "event"},
            1: {"name": "event_type"},
            2: {"name": "data16"},
            3: {"name": "data"},
        },
    },
    23: {
        "name": "device_info",
        "fields": {
            253: {"name": "timestamp", "type": "date_time"},
            0: {"name": "device_index"},
            1: {"name": "device_type"},
            2: {"name": "manufacturer", "enum": MANUFACTURERS},
            3: {"name": "serial_number"},
            4: {"name": "product"},
            5: {"name": "software_version", "scale": 100},
            6: {"name": "hardware_version"},
            10: {"name": "battery_voltage", "scale": 256},
            18: {"name": "product_name"},
            25: {"name": "antplus_device_type"},
            27: {"name": "sensor_position"},
        },
    },
    34: {
        "name": "activity",
        "fields": {
            253: {"name": "timestamp", "type": "date_time"},
            0: {"name": "total_timer_time", "scale": 1000},
            1: {"name": "num_sessions"},
            2: {"name": "type"},
            3: {"name": "event"},
            4: {"name": "event_type"},
            5: {"name": "local_timestamp"},
        },
    },
}


@dataclass
class FieldDefinition:
    field_num: int
    size: int
    base_type: int
    is_developer: bool = False


@dataclass
class MessageDefinition:
    local_message: int
    global_message: int
    endian: str
    fields: list[FieldDefinition]
    developer_fields: list[FieldDefinition]


class FitParserError(Exception):
    pass


def decode_fit_timestamp(value: int | None) -> str | None:
    if value is None:
        return None
    dt = FIT_EPOCH + timedelta(seconds=value)
    return dt.isoformat()


def semicircles_to_degrees(value: int | None) -> float | None:
    if value is None:
        return None
    return value * (180.0 / 2**31)


def sanitize_cell(value: Any) -> Any:
    if value is None:
        return ""
    if isinstance(value, float):
        if math.isnan(value) or math.isinf(value):
            return ""
        return f"{value:.6f}".rstrip("0").rstrip(".")
    return value


def decode_base_value(raw: bytes, base_type: int, endian: str) -> Any:
    base = BASE_TYPES.get(base_type)
    if base is None:
        return raw.hex()

    name = base["name"]
    if name == "string":
        return raw.split(b"\x00", 1)[0].decode("utf-8", errors="replace").strip()

    if base["fmt"] is None:
        return raw.hex()

    fmt = endian + base["fmt"]
    if len(raw) != base["size"]:
        if len(raw) % base["size"] != 0:
            return raw.hex()
        values = []
        for offset in range(0, len(raw), base["size"]):
            chunk = raw[offset : offset + base["size"]]
            value = struct.unpack(fmt, chunk)[0]
            if value == base["invalid"]:
                values.append(None)
            else:
                values.append(value)
        return values

    value = struct.unpack(fmt, raw)[0]
    if value == base["invalid"]:
        return None
    return value


def apply_field_profile(value: Any, field_profile: dict[str, Any] | None) -> Any:
    if value is None or field_profile is None:
        return value

    if isinstance(value, list):
        return [apply_field_profile(item, field_profile) for item in value]

    if "type" in field_profile and field_profile["type"] == "date_time":
        return decode_fit_timestamp(value)

    if "transform" in field_profile and field_profile["transform"] == "semicircles_to_degrees":
        return semicircles_to_degrees(value)

    if "scale" in field_profile:
        value = value / field_profile["scale"]

    if "offset" in field_profile:
        value = value - field_profile["offset"]

    if "enum" in field_profile:
        return field_profile["enum"].get(value, value)

    return value


def crc16_fit(data: bytes) -> int:
    crc = 0
    for byte in data:
        crc ^= byte
        for _ in range(8):
            if crc & 1:
                crc = (crc >> 1) ^ 0xA001
            else:
                crc >>= 1
    return crc & 0xFFFF


class FitParser:
    def __init__(self, payload: bytes):
        self.payload = payload
        self.offset = 0
        self.definitions: dict[int, MessageDefinition] = {}
        self.last_timestamp_raw: int | None = None

    def read(self, size: int) -> bytes:
        if self.offset + size > len(self.payload):
            raise FitParserError("Unexpected end of FIT payload")
        data = self.payload[self.offset : self.offset + size]
        self.offset += size
        return data

    def parse(self) -> dict[str, Any]:
        header = self.parse_header()
        records = self.parse_records(header["data_size"])
        file_crc = None
        computed_crc = None
        if self.offset + 2 <= len(self.payload):
            file_crc = struct.unpack("<H", self.read(2))[0]
            computed_crc = crc16_fit(self.payload[: self.offset - 2])

        return {
            "header": header,
            "messages": records,
            "file_crc": file_crc,
            "computed_crc": computed_crc,
        }

    def parse_header(self) -> dict[str, Any]:
        header_size = self.read(1)[0]
        rest = self.read(header_size - 1)
        if header_size < 12:
            raise FitParserError(f"Unsupported FIT header size: {header_size}")

        protocol_version = rest[0]
        profile_version = struct.unpack("<H", rest[1:3])[0]
        data_size = struct.unpack("<I", rest[3:7])[0]
        signature = rest[7:11]
        if signature != b".FIT":
            raise FitParserError("Invalid FIT signature")

        header_crc = None
        if header_size >= 14:
            header_crc = struct.unpack("<H", rest[11:13])[0]

        return {
            "header_size": header_size,
            "protocol_version": protocol_version,
            "profile_version": profile_version,
            "data_size": data_size,
            "header_crc": header_crc,
        }

    def parse_records(self, data_size: int) -> list[dict[str, Any]]:
        end_of_data = self.offset + data_size
        records: list[dict[str, Any]] = []

        while self.offset < end_of_data:
            header_byte = self.read(1)[0]
            if header_byte & 0x80:
                local_message = (header_byte >> 5) & 0x03
                time_offset = header_byte & 0x1F
                records.append(self.parse_data_message(local_message, time_offset))
                continue

            is_definition = bool(header_byte & 0x40)
            has_developer_data = bool(header_byte & 0x20)
            local_message = header_byte & 0x0F

            if is_definition:
                records.append(self.parse_definition_message(local_message, has_developer_data))
            else:
                records.append(self.parse_data_message(local_message, None))

        if self.offset != end_of_data:
            raise FitParserError("FIT data size mismatch while parsing records")

        return records

    def parse_definition_message(self, local_message: int, has_developer_data: bool) -> dict[str, Any]:
        _reserved = self.read(1)
        architecture = self.read(1)[0]
        endian = ">" if architecture else "<"
        global_message = struct.unpack(endian + "H", self.read(2))[0]
        field_count = self.read(1)[0]

        fields = []
        for _ in range(field_count):
            field_num, size, base_type = struct.unpack("BBB", self.read(3))
            fields.append(FieldDefinition(field_num=field_num, size=size, base_type=base_type))

        developer_fields = []
        if has_developer_data:
            developer_count = self.read(1)[0]
            for _ in range(developer_count):
                field_num, size, dev_data_index = struct.unpack("BBB", self.read(3))
                developer_fields.append(
                    FieldDefinition(field_num=field_num, size=size, base_type=0x0D, is_developer=True)
                )

        self.definitions[local_message] = MessageDefinition(
            local_message=local_message,
            global_message=global_message,
            endian=endian,
            fields=fields,
            developer_fields=developer_fields,
        )

        profile = PROFILE.get(global_message, {})
        return {
            "kind": "definition",
            "local_message": local_message,
            "global_message": global_message,
            "message_name": profile.get("name", f"global_{global_message}"),
        }

    def parse_data_message(self, local_message: int, compressed_time_offset: int | None) -> dict[str, Any]:
        definition = self.definitions.get(local_message)
        if definition is None:
            raise FitParserError(f"Data message references undefined local message {local_message}")

        profile = PROFILE.get(definition.global_message, {})
        field_profiles = profile.get("fields", {})

        raw_values: dict[int, Any] = {}
        decoded_values: dict[str, Any] = {}

        for field_def in definition.fields:
            raw = self.read(field_def.size)
            value = decode_base_value(raw, field_def.base_type, definition.endian)
            raw_values[field_def.field_num] = value

            field_profile = field_profiles.get(field_def.field_num)
            field_name = field_profile["name"] if field_profile else f"field_{field_def.field_num}"
            decoded_values[field_name] = apply_field_profile(value, field_profile)

        for developer_def in definition.developer_fields:
            raw = self.read(developer_def.size)
            decoded_values[f"developer_field_{developer_def.field_num}"] = raw.hex()

        if compressed_time_offset is not None:
            timestamp = self.expand_compressed_timestamp(compressed_time_offset)
            decoded_values.setdefault("timestamp", decode_fit_timestamp(timestamp))
            raw_values.setdefault(253, timestamp)

        raw_timestamp = raw_values.get(253)
        if isinstance(raw_timestamp, int):
            self.last_timestamp_raw = raw_timestamp
        elif "timestamp" in decoded_values and compressed_time_offset is not None:
            self.last_timestamp_raw = raw_values.get(253)

        return {
            "kind": "data",
            "local_message": local_message,
            "global_message": definition.global_message,
            "message_name": profile.get("name", f"global_{definition.global_message}"),
            "fields": decoded_values,
        }

    def expand_compressed_timestamp(self, time_offset: int) -> int | None:
        if self.last_timestamp_raw is None:
            return None
        timestamp = (self.last_timestamp_raw & ~0x1F) + time_offset
        if timestamp < self.last_timestamp_raw:
            timestamp += 0x20
        return timestamp


def summarize_activity(parsed: dict[str, Any]) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    activity_info: dict[str, Any] = {}
    samples: list[dict[str, Any]] = []
    laps: list[dict[str, Any]] = []
    devices: list[dict[str, Any]] = []

    for message in parsed["messages"]:
        if message["kind"] != "data":
            continue

        name = message["message_name"]
        fields = message["fields"]

        if name == "file_id":
            for key in ("type", "manufacturer", "product", "serial_number", "time_created", "product_name"):
                if key in fields and fields[key] not in ("", None):
                    activity_info[f"file_{key}"] = fields[key]
        elif name == "sport":
            for key in ("sport", "sub_sport", "name"):
                if key in fields and fields[key] not in ("", None):
                    activity_info[key] = fields[key]
        elif name == "session":
            for key, value in fields.items():
                if value not in ("", None) and not key.startswith("field_"):
                    activity_info[key] = value
        elif name == "activity":
            for key, value in fields.items():
                if value not in ("", None) and not key.startswith("field_"):
                    activity_info[f"activity_{key}"] = value
        elif name == "lap":
            laps.append(fields)
        elif name == "device_info":
            devices.append(fields)
        elif name == "record":
            samples.append(fields)

    activity_info["lap_count"] = len(laps)
    if devices:
        activity_info["device_count"] = len(devices)
        for index, device in enumerate(devices[:5], start=1):
            if device.get("product_name"):
                activity_info[f"device_{index}_product_name"] = device["product_name"]
            if device.get("manufacturer"):
                activity_info[f"device_{index}_manufacturer"] = device["manufacturer"]
            if device.get("serial_number"):
                activity_info[f"device_{index}_serial_number"] = device["serial_number"]

    if samples:
        activity_info["sample_count"] = len(samples)
        if "timestamp" in samples[0]:
            activity_info.setdefault("first_sample_timestamp", samples[0]["timestamp"])
        if "timestamp" in samples[-1]:
            activity_info.setdefault("last_sample_timestamp", samples[-1]["timestamp"])

    return activity_info, samples


def sample_columns(samples: list[dict[str, Any]]) -> list[str]:
    preferred = [
        "timestamp",
        "position_lat",
        "position_long",
        "distance",
        "speed",
        "enhanced_speed",
        "altitude",
        "enhanced_altitude",
        "heart_rate",
        "cadence",
        "fractional_cadence",
        "power",
        "temperature",
        "respiration_rate",
        "vertical_oscillation",
        "stance_time_percent",
        "stance_time",
        "active_time",
        "accumulated_power",
        "vertical_speed",
    ]

    seen = set()
    for sample in samples:
        seen.update(
            key
            for key in sample.keys()
            if not key.startswith("field_") and not key.startswith("developer_field_")
        )

    columns = [column for column in preferred if column in seen]
    columns.extend(sorted(seen - set(columns)))
    return columns


def write_csv(output_path: Path, source_path: Path, activity_info: dict[str, Any], samples: list[dict[str, Any]]) -> None:
    columns = sample_columns(samples)
    with output_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["# fit_source", str(source_path)])
        for key in sorted(activity_info):
            writer.writerow([f"# {key}", sanitize_cell(activity_info[key])])
        writer.writerow([])
        writer.writerow(columns)
        for sample in samples:
            writer.writerow([sanitize_cell(sample.get(column)) for column in columns])


def main() -> int:
    parser = argparse.ArgumentParser(description="Convert a Garmin FIT activity file to CSV.")
    parser.add_argument("input", type=Path, help="Path to the .fit file")
    parser.add_argument("-o", "--output", type=Path, help="Output CSV path")
    args = parser.parse_args()

    input_path = args.input.expanduser().resolve()
    output_path = args.output.expanduser().resolve() if args.output else input_path.with_suffix(".csv")

    payload = input_path.read_bytes()
    parsed = FitParser(payload).parse()
    activity_info, samples = summarize_activity(parsed)

    activity_info["fit_protocol_version"] = parsed["header"]["protocol_version"]
    activity_info["fit_profile_version"] = parsed["header"]["profile_version"]
    activity_info["fit_data_size"] = parsed["header"]["data_size"]
    if parsed["file_crc"] is not None:
        activity_info["fit_crc_from_file"] = f"0x{parsed['file_crc']:04x}"
    if parsed["computed_crc"] is not None:
        activity_info["fit_crc_computed"] = f"0x{parsed['computed_crc']:04x}"
        activity_info["fit_crc_match"] = parsed["computed_crc"] == parsed["file_crc"]

    write_csv(output_path, input_path, activity_info, samples)
    print(f"Wrote {len(samples)} samples to {output_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
