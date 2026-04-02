const FIT_EPOCH_MS = Date.UTC(1989, 11, 31, 0, 0, 0);
const STORAGE_KEY = "garmin-stats-v2-history";
const HISTORY_LIMIT = 8;

const BASE_TYPES = {
  0x00: { name: "enum", size: 1, format: "u8", invalid: 0xff },
  0x01: { name: "sint8", size: 1, format: "i8", invalid: 0x7f },
  0x02: { name: "uint8", size: 1, format: "u8", invalid: 0xff },
  0x83: { name: "sint16", size: 2, format: "i16", invalid: 0x7fff },
  0x84: { name: "uint16", size: 2, format: "u16", invalid: 0xffff },
  0x85: { name: "sint32", size: 4, format: "i32", invalid: 0x7fffffff },
  0x86: { name: "uint32", size: 4, format: "u32", invalid: 0xffffffff },
  0x07: { name: "string", size: 1, format: "string", invalid: null },
  0x88: { name: "float32", size: 4, format: "f32", invalid: null },
  0x89: { name: "float64", size: 8, format: "f64", invalid: null },
  0x0a: { name: "uint8z", size: 1, format: "u8", invalid: 0x00 },
  0x8b: { name: "uint16z", size: 2, format: "u16", invalid: 0x0000 },
  0x8c: { name: "uint32z", size: 4, format: "u32", invalid: 0x00000000 },
  0x0d: { name: "byte", size: 1, format: "u8", invalid: null },
};

const MANUFACTURERS = { 1: "Garmin" };
const FILE_TYPES = { 4: "activity" };
const SPORTS = {
  0: "generic",
  1: "running",
  2: "cycling",
  3: "transition",
  4: "fitness_equipment",
  5: "swimming",
  11: "walking",
  17: "hiking",
  25: "HIIT",
};
const SUB_SPORTS = {
  0: "generic",
  1: "treadmill",
  3: "trail",
  4: "track",
  7: "road",
  20: "strength_training",
  45: "indoor_running",
};

const PROFILE = {
  0: {
    name: "file_id",
    fields: {
      0: { name: "type", enum: FILE_TYPES },
      1: { name: "manufacturer", enum: MANUFACTURERS },
      2: { name: "product" },
      3: { name: "serial_number" },
      4: { name: "time_created", type: "date_time" },
      8: { name: "product_name" },
    },
  },
  12: {
    name: "sport",
    fields: {
      0: { name: "sport", enum: SPORTS },
      1: { name: "sub_sport", enum: SUB_SPORTS },
      3: { name: "name" },
    },
  },
  18: {
    name: "session",
    fields: {
      253: { name: "timestamp", type: "date_time" },
      2: { name: "start_time", type: "date_time" },
      5: { name: "sport", enum: SPORTS },
      6: { name: "sub_sport", enum: SUB_SPORTS },
      7: { name: "total_elapsed_time", scale: 1000 },
      8: { name: "total_timer_time", scale: 1000 },
      9: { name: "total_distance", scale: 100 },
      11: { name: "total_calories" },
      14: { name: "avg_speed", scale: 1000 },
      15: { name: "max_speed", scale: 1000 },
      16: { name: "avg_heart_rate" },
      17: { name: "max_heart_rate" },
      18: { name: "avg_cadence" },
      19: { name: "max_cadence" },
      20: { name: "avg_power" },
      21: { name: "max_power" },
      22: { name: "total_ascent" },
      23: { name: "total_descent" },
      89: { name: "avg_respiration_rate", scale: 100 },
    },
  },
  19: {
    name: "lap",
    fields: {
      253: { name: "timestamp", type: "date_time" },
      2: { name: "start_time", type: "date_time" },
      7: { name: "total_elapsed_time", scale: 1000 },
      8: { name: "total_timer_time", scale: 1000 },
      9: { name: "total_distance", scale: 100 },
      11: { name: "total_calories" },
      13: { name: "avg_speed", scale: 1000 },
      14: { name: "max_speed", scale: 1000 },
      15: { name: "avg_heart_rate" },
      16: { name: "max_heart_rate" },
      17: { name: "avg_cadence" },
      18: { name: "max_cadence" },
      19: { name: "avg_power" },
      20: { name: "max_power" },
    },
  },
  20: {
    name: "record",
    fields: {
      253: { name: "timestamp", type: "date_time" },
      0: { name: "position_lat", transform: "semicircles_to_degrees" },
      1: { name: "position_long", transform: "semicircles_to_degrees" },
      2: { name: "altitude", scale: 5, offset: 500 },
      3: { name: "heart_rate" },
      4: { name: "cadence" },
      5: { name: "distance", scale: 100 },
      6: { name: "speed", scale: 1000 },
      7: { name: "power" },
      13: { name: "temperature" },
      39: { name: "vertical_oscillation", scale: 10 },
      40: { name: "stance_time_percent", scale: 100 },
      41: { name: "stance_time", scale: 10 },
      62: { name: "enhanced_speed", scale: 1000 },
      73: { name: "respiration_rate", scale: 100 },
      78: { name: "enhanced_altitude", scale: 5, offset: 500 },
      83: { name: "active_time", scale: 1000 },
      87: { name: "vertical_speed", scale: 1000 },
    },
  },
  23: {
    name: "device_info",
    fields: {
      2: { name: "manufacturer", enum: MANUFACTURERS },
      3: { name: "serial_number" },
      4: { name: "product" },
      18: { name: "product_name" },
    },
  },
};

const ui = {
  app: document.getElementById("app"),
  statusText: document.getElementById("status-text"),
  fileName: document.getElementById("file-name"),
  dropzone: document.getElementById("dropzone"),
  fileInput: document.getElementById("file-input"),
  loadSample: document.getElementById("load-sample"),
  summaryGrid: document.getElementById("summary-grid"),
  comparisonPanel: document.getElementById("comparison-panel"),
  comparisonNote: document.getElementById("comparison-note"),
  comparisonSummary: document.getElementById("comparison-summary"),
  comparisonTable: document.getElementById("comparison-table"),
  pauseGapSummary: document.getElementById("pause-gap-summary"),
  splitAnalysis: document.getElementById("split-analysis"),
  insights: document.getElementById("insights"),
  coverage: document.getElementById("coverage"),
  trackSvg: document.getElementById("track-svg"),
  trackMetric: document.getElementById("track-metric"),
  historyList: document.getElementById("history-list"),
  pointDetails: document.getElementById("point-details"),
  zones: document.getElementById("zones"),
  kmSplitsTable: document.getElementById("km-splits-table"),
  lapsTable: document.getElementById("laps-table"),
  samplesTable: document.getElementById("samples-table"),
  tableNote: document.getElementById("table-note"),
  charts: {
    heartRate: document.getElementById("chart-heart-rate"),
    power: document.getElementById("chart-power"),
    altitude: document.getElementById("chart-altitude"),
    pace: document.getElementById("chart-pace"),
    cadence: document.getElementById("chart-cadence"),
  },
};

const state = {
  activities: [],
  historyMeta: loadHistoryMeta(),
  currentId: null,
  compareId: null,
  selectedSampleIndex: null,
  hoveredSampleIndex: null,
  trackColorMetric: "pace",
};

class FitParser {
  constructor(arrayBuffer) {
    this.bytes = new Uint8Array(arrayBuffer);
    this.view = new DataView(arrayBuffer);
    this.offset = 0;
    this.definitions = new Map();
    this.lastTimestampRaw = null;
  }

  readUint8() {
    const value = this.view.getUint8(this.offset);
    this.offset += 1;
    return value;
  }

  readBytes(size) {
    const value = this.bytes.slice(this.offset, this.offset + size);
    this.offset += size;
    return value;
  }

  parse() {
    const header = this.parseHeader();
    const messages = this.parseMessages(header.dataSize);
    return { header, messages };
  }

  parseHeader() {
    const headerSize = this.readUint8();
    const rest = this.readBytes(headerSize - 1);
    const dataView = new DataView(rest.buffer, rest.byteOffset, rest.byteLength);
    const signature = String.fromCharCode(...rest.slice(7, 11));
    if (signature !== ".FIT") {
      throw new Error("Invalid FIT signature");
    }
    return {
      headerSize,
      protocolVersion: rest[0],
      profileVersion: dataView.getUint16(1, true),
      dataSize: dataView.getUint32(3, true),
    };
  }

  parseMessages(dataSize) {
    const endOffset = this.offset + dataSize;
    const messages = [];
    while (this.offset < endOffset) {
      const recordHeader = this.readUint8();
      if (recordHeader & 0x80) {
        messages.push(this.parseDataMessage((recordHeader >> 5) & 0x03, recordHeader & 0x1f));
        continue;
      }
      const isDefinition = Boolean(recordHeader & 0x40);
      const hasDeveloperData = Boolean(recordHeader & 0x20);
      const localMessage = recordHeader & 0x0f;
      if (isDefinition) {
        messages.push(this.parseDefinitionMessage(localMessage, hasDeveloperData));
      } else {
        messages.push(this.parseDataMessage(localMessage, null));
      }
    }
    return messages;
  }

  parseDefinitionMessage(localMessage, hasDeveloperData) {
    this.readUint8();
    const architecture = this.readUint8();
    const littleEndian = architecture === 0;
    const globalMessage = this.view.getUint16(this.offset, littleEndian);
    this.offset += 2;
    const fieldCount = this.readUint8();
    const fields = [];
    for (let index = 0; index < fieldCount; index += 1) {
      fields.push({
        fieldNum: this.readUint8(),
        size: this.readUint8(),
        baseType: this.readUint8(),
      });
    }

    const developerFields = [];
    if (hasDeveloperData) {
      const developerCount = this.readUint8();
      for (let index = 0; index < developerCount; index += 1) {
        developerFields.push({
          fieldNum: this.readUint8(),
          size: this.readUint8(),
          developerDataIndex: this.readUint8(),
        });
      }
    }

    this.definitions.set(localMessage, {
      localMessage,
      globalMessage,
      littleEndian,
      fields,
      developerFields,
    });

    return { kind: "definition", localMessage, globalMessage };
  }

  parseDataMessage(localMessage, compressedTimeOffset) {
    const definition = this.definitions.get(localMessage);
    if (!definition) {
      throw new Error(`Missing definition for local message ${localMessage}`);
    }

    const profile = PROFILE[definition.globalMessage] ?? {};
    const fieldProfiles = profile.fields ?? {};
    const fields = {};
    const rawValues = {};

    for (const fieldDefinition of definition.fields) {
      const raw = this.readBytes(fieldDefinition.size);
      const value = decodeBaseValue(raw, fieldDefinition.baseType, definition.littleEndian);
      rawValues[fieldDefinition.fieldNum] = value;
      const fieldProfile = fieldProfiles[fieldDefinition.fieldNum];
      const fieldName = fieldProfile?.name ?? `field_${fieldDefinition.fieldNum}`;
      fields[fieldName] = applyFieldProfile(value, fieldProfile);
    }

    for (const fieldDefinition of definition.developerFields) {
      this.readBytes(fieldDefinition.size);
    }

    if (compressedTimeOffset !== null) {
      const timestamp = this.expandCompressedTimestamp(compressedTimeOffset);
      if (timestamp !== null && !fields.timestamp) {
        fields.timestamp = decodeFitTimestamp(timestamp);
      }
      rawValues[253] = timestamp;
    }

    if (Number.isInteger(rawValues[253])) {
      this.lastTimestampRaw = rawValues[253];
    }

    return {
      kind: "data",
      localMessage,
      globalMessage: definition.globalMessage,
      messageName: profile.name ?? `global_${definition.globalMessage}`,
      fields,
    };
  }

  expandCompressedTimestamp(timeOffset) {
    if (this.lastTimestampRaw === null) return null;
    let next = (this.lastTimestampRaw & ~0x1f) + timeOffset;
    if (next < this.lastTimestampRaw) next += 0x20;
    return next;
  }
}

function decodeBaseValue(raw, baseTypeId, littleEndian) {
  const baseType = BASE_TYPES[baseTypeId];
  if (!baseType) return null;

  if (baseType.format === "string") {
    const bytes = Array.from(raw).filter((byte) => byte !== 0);
    return new TextDecoder().decode(new Uint8Array(bytes)).trim();
  }

  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const readSingle = (offset) => {
    switch (baseType.format) {
      case "u8": return view.getUint8(offset);
      case "i8": return view.getInt8(offset);
      case "u16": return view.getUint16(offset, littleEndian);
      case "i16": return view.getInt16(offset, littleEndian);
      case "u32": return view.getUint32(offset, littleEndian);
      case "i32": return view.getInt32(offset, littleEndian);
      case "f32": return view.getFloat32(offset, littleEndian);
      case "f64": return view.getFloat64(offset, littleEndian);
      default: return null;
    }
  };

  if (raw.byteLength === baseType.size) {
    const value = readSingle(0);
    return value === baseType.invalid ? null : value;
  }

  const items = [];
  for (let offset = 0; offset < raw.byteLength; offset += baseType.size) {
    const value = readSingle(offset);
    items.push(value === baseType.invalid ? null : value);
  }
  return items;
}

function applyFieldProfile(value, fieldProfile) {
  if (value === null || value === undefined || !fieldProfile) return value;
  if (Array.isArray(value)) return value.map((item) => applyFieldProfile(item, fieldProfile));
  if (fieldProfile.type === "date_time") return decodeFitTimestamp(value);
  if (fieldProfile.transform === "semicircles_to_degrees") return value * (180 / 2 ** 31);

  let next = value;
  if (fieldProfile.scale) next /= fieldProfile.scale;
  if (fieldProfile.offset) next -= fieldProfile.offset;
  if (fieldProfile.enum) return fieldProfile.enum[next] ?? next;
  return next;
}

function decodeFitTimestamp(seconds) {
  return new Date(FIT_EPOCH_MS + seconds * 1000).toISOString();
}

function summarize(parsed) {
  const summary = {};
  const laps = [];
  const samples = [];
  const devices = [];

  for (const message of parsed.messages) {
    if (message.kind !== "data") continue;
    const { messageName, fields } = message;
    if (messageName === "file_id") {
      for (const key of ["type", "manufacturer", "product", "serial_number", "time_created", "product_name"]) {
        if (hasValue(fields[key])) summary[`file_${key}`] = fields[key];
      }
    } else if (messageName === "sport") {
      for (const key of ["sport", "sub_sport", "name"]) {
        if (hasValue(fields[key])) summary[key] = fields[key];
      }
    } else if (messageName === "session") {
      for (const [key, value] of Object.entries(fields)) {
        if (!key.startsWith("field_") && hasValue(value)) summary[key] = value;
      }
    } else if (messageName === "lap") {
      laps.push(fields);
    } else if (messageName === "record") {
      samples.push(fields);
    } else if (messageName === "device_info") {
      devices.push(fields);
    }
  }

  summary.sample_count = samples.length;
  summary.lap_count = laps.length;
  summary.fit_protocol_version = parsed.header.protocolVersion;
  summary.fit_profile_version = parsed.header.profileVersion;

  if (samples.length) {
    summary.first_sample_timestamp = samples[0].timestamp;
    summary.last_sample_timestamp = samples[samples.length - 1].timestamp;
  }

  devices.slice(0, 5).forEach((device, index) => {
    const prefix = `device_${index + 1}`;
    if (device.product_name) summary[`${prefix}_product_name`] = device.product_name;
    if (device.manufacturer) summary[`${prefix}_manufacturer`] = device.manufacturer;
    if (device.serial_number) summary[`${prefix}_serial_number`] = device.serial_number;
  });
  summary.device_count = devices.length;

  return { summary, laps, samples };
}

function hasValue(value) {
  return value !== undefined && value !== null && value !== "";
}

function numericValue(value) {
  if (!hasValue(value)) return NaN;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function formatNumber(value, digits = 1) {
  if (!Number.isFinite(Number(value))) return "—";
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: digits });
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) return "—";
  const rounded = Math.round(seconds);
  const hrs = Math.floor(rounded / 3600);
  const mins = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function formatShortDuration(seconds) {
  if (!Number.isFinite(seconds)) return "—";
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds - mins * 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function formatPace(secondsPerKm) {
  if (!Number.isFinite(secondsPerKm) || secondsPerKm <= 0) return "—";
  const mins = Math.floor(secondsPerKm / 60);
  const secs = secondsPerKm - mins * 60;
  return `${mins}:${secs.toFixed(1).padStart(4, "0")}/km`;
}

function formatClock(timestamp) {
  if (!hasValue(timestamp)) return "—";
  return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function formatDate(timestamp) {
  if (!hasValue(timestamp)) return "—";
  return new Date(timestamp).toLocaleString([], { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function isRunningActivity(summary) {
  return String(summary.sport || "").toLowerCase() === "running";
}

function displayCadence(value, summary) {
  const cadence = numericValue(value);
  if (!Number.isFinite(cadence)) return NaN;
  return isRunningActivity(summary) ? cadence * 2 : cadence;
}

function enrichActivity(base, fileName, sourceLabel) {
  const summary = { ...base.summary };
  const samples = base.samples.map((sample, index) => {
    const speed = numericValue(sample.enhanced_speed ?? sample.speed);
    const cadenceRaw = numericValue(sample.cadence);
    const distance = numericValue(sample.distance);
    return {
      ...sample,
      index,
      timestamp_ms: Date.parse(sample.timestamp),
      distance_m: distance,
      altitude_m: numericValue(sample.enhanced_altitude ?? sample.altitude),
      heart_rate_bpm: numericValue(sample.heart_rate),
      power_w: numericValue(sample.power),
      cadence_spm: displayCadence(cadenceRaw, summary),
      speed_mps: speed,
      lat: numericValue(sample.position_lat),
      lon: numericValue(sample.position_long),
      interval_type: index === 0 ? "start" : "unknown",
      interval_dt_s: 0,
      interval_distance_m: 0,
      interval_moving_time_s: 0,
      segment_id: 0,
      segment_moving_elapsed_s: 0,
      activity_moving_elapsed_s: 0,
    };
  });

  let currentSegmentId = 0;
  let cumulativeMovingTime = 0;
  for (let index = 0; index < samples.length; index += 1) {
    const sample = samples[index];
    if (index === 0) {
      sample.derived_speed_mps = sample.speed_mps > 0 ? sample.speed_mps : NaN;
      sample.pace_sec_per_km = NaN;
      sample.activity_moving_elapsed_s = 0;
      continue;
    }

    const previous = samples[index - 1];
    const dtSeconds = (sample.timestamp_ms - previous.timestamp_ms) / 1000;
    const ddMeters = Math.max(sample.distance_m - previous.distance_m, 0);
    const gpsDistance = haversineMeters(previous.lat, previous.lon, sample.lat, sample.lon);
    const derivedFromDistance = dtSeconds > 0 ? ddMeters / dtSeconds : NaN;
    let derivedSpeed = sample.speed_mps;
    if (!(derivedSpeed > 0) && Number.isFinite(derivedFromDistance) && derivedFromDistance >= 0) {
      derivedSpeed = derivedFromDistance;
    }

    const looksLikePause =
      dtSeconds > 2.5 &&
      ddMeters < 1.5 &&
      (!Number.isFinite(sample.cadence_spm) || sample.cadence_spm < 30);
    const looksLikeGap =
      dtSeconds > 12 ||
      (Number.isFinite(gpsDistance) && dtSeconds > 3 && gpsDistance / dtSeconds > 8);

    sample.interval_dt_s = Number.isFinite(dtSeconds) ? dtSeconds : 0;
    sample.interval_distance_m = Number.isFinite(ddMeters) ? ddMeters : 0;

    if (looksLikeGap) {
      currentSegmentId += 1;
      sample.interval_type = "gap";
      sample.interval_moving_time_s = 0;
      sample.segment_id = currentSegmentId;
      sample.segment_moving_elapsed_s = 0;
      sample.activity_moving_elapsed_s = cumulativeMovingTime;
      sample.derived_speed_mps = NaN;
      sample.pace_sec_per_km = NaN;
      continue;
    }

    if (looksLikePause) {
      currentSegmentId += 1;
      sample.interval_type = "pause";
      sample.interval_moving_time_s = 0;
      sample.segment_id = currentSegmentId;
      sample.segment_moving_elapsed_s = 0;
      sample.activity_moving_elapsed_s = cumulativeMovingTime;
      sample.derived_speed_mps = NaN;
      sample.pace_sec_per_km = NaN;
      continue;
    }

    sample.interval_type = "moving";
    sample.interval_moving_time_s = dtSeconds > 0 ? dtSeconds : 0;
    sample.segment_id = currentSegmentId;
    sample.segment_moving_elapsed_s =
      previous.segment_id === currentSegmentId
        ? previous.segment_moving_elapsed_s + sample.interval_moving_time_s
        : sample.interval_moving_time_s;
    cumulativeMovingTime += sample.interval_moving_time_s;
    sample.activity_moving_elapsed_s = cumulativeMovingTime;
    sample.derived_speed_mps = derivedSpeed > 0 ? derivedSpeed : NaN;
  }

  const groupedSegments = groupBy(samples.filter((sample) => sample.interval_type !== "gap"), (sample) => sample.segment_id);
  groupedSegments.forEach((segment) => {
    segment.forEach((sample, segmentIndex) => {
      if (sample.interval_type !== "moving") {
        sample.pace_sec_per_km = NaN;
        return;
      }
      const windowSeconds = 15;
      let left = segmentIndex;
      let right = segmentIndex;
      while (left > 0 && sample.segment_moving_elapsed_s - segment[left - 1].segment_moving_elapsed_s <= windowSeconds / 2) {
        left -= 1;
      }
      while (
        right < segment.length - 1 &&
        segment[right + 1].segment_moving_elapsed_s - sample.segment_moving_elapsed_s <= windowSeconds / 2
      ) {
        right += 1;
      }

      while (left < segmentIndex && segment[left].interval_type !== "moving") left += 1;
      while (right > segmentIndex && segment[right].interval_type !== "moving") right -= 1;

      const leftSample = segment[left];
      const rightSample = segment[right];
      const movingDelta = rightSample.segment_moving_elapsed_s - leftSample.segment_moving_elapsed_s;
      const distanceDelta = rightSample.distance_m - leftSample.distance_m;
      const windowSpeeds = segment
        .slice(left, right + 1)
        .map((item) => item.derived_speed_mps)
        .filter(Number.isFinite)
        .filter((value) => value >= 1.2 && value <= 6.8);
      const medianWindowSpeed = median(windowSpeeds);
      const distanceWindowSpeed =
        movingDelta > 0 && distanceDelta >= 0
          ? distanceDelta / movingDelta
          : sample.derived_speed_mps;
      const candidateSpeeds = [distanceWindowSpeed, medianWindowSpeed, sample.derived_speed_mps]
        .filter(Number.isFinite)
        .filter((value) => value >= 1.2 && value <= 6.8);
      const smoothedSpeed = candidateSpeeds.length ? median(candidateSpeeds) : NaN;
      sample.smoothed_speed_mps = smoothedSpeed > 0 ? smoothedSpeed : NaN;
      sample.pace_sec_per_km = sample.smoothed_speed_mps > 0 ? 1000 / sample.smoothed_speed_mps : NaN;
    });
  });

  const laps = base.laps.map((lap, index) => ({
    ...lap,
    lap_number: index + 1,
    avg_cadence_spm: displayCadence(lap.avg_cadence, summary),
  }));

  const kmSplits = deriveKilometerSplits(samples);
  const splitAnalysis = deriveSplitAnalysis(kmSplits);
  const zones = deriveZones(samples, summary);
  const coverage = computeCoverage(samples);
  const pauseGapEvents = derivePauseGapEvents(samples);
  const insights = buildInsights({ summary, samples, kmSplits, zones });

  const activity = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    fileName,
    sourceLabel,
    importedAt: new Date().toISOString(),
    summary,
    laps,
    samples,
    kmSplits,
    splitAnalysis,
    zones,
    coverage,
    pauseGapEvents,
    insights,
  };

  return activity;
}

function deriveKilometerSplits(samples) {
  const valid = samples.filter((sample) => Number.isFinite(sample.distance_m) && Number.isFinite(sample.timestamp_ms));
  if (!valid.length) return [];

  const splits = [];
  let startIndex = 0;
  let targetMeters = 1000;
  while (targetMeters <= valid[valid.length - 1].distance_m + 1) {
    const endIndex = valid.findIndex((sample, index) => index >= startIndex && sample.distance_m >= targetMeters);
    if (endIndex === -1) break;
    const segment = valid.slice(startIndex, endIndex + 1);
    if (segment.length >= 2) {
      const start = segment[0];
      const end = segment[segment.length - 1];
      const segmentDistance = end.distance_m - start.distance_m;
      const movingTime = segment.reduce((sum, sample) => sum + (sample.interval_moving_time_s || 0), 0);
      splits.push({
        split_label: `KM ${splits.length + 1}`,
        split_number: splits.length + 1,
        start_time: start.timestamp,
        end_time: end.timestamp,
        distance_m: segmentDistance,
        duration_s: movingTime,
        pace_sec_per_km: segmentDistance > 0 ? movingTime / (segmentDistance / 1000) : NaN,
        avg_hr: average(segment.map((sample) => sample.heart_rate_bpm)),
        avg_power: average(segment.map((sample) => sample.power_w)),
        avg_cadence: average(segment.map((sample) => sample.cadence_spm)),
      });
    }
    startIndex = endIndex;
    targetMeters += 1000;
  }
  return splits;
}

function deriveSplitAnalysis(kmSplits) {
  if (!kmSplits.length) return [];

  const validPaces = kmSplits.map((split) => split.pace_sec_per_km).filter(Number.isFinite);
  const validHr = kmSplits.map((split) => split.avg_hr).filter(Number.isFinite);
  const validPower = kmSplits.map((split) => split.avg_power).filter(Number.isFinite);
  const fastest = kmSplits.reduce((best, split) => (!best || split.pace_sec_per_km < best.pace_sec_per_km ? split : best), null);
  const slowest = kmSplits.reduce((worst, split) => (!worst || split.pace_sec_per_km > worst.pace_sec_per_km ? split : worst), null);
  const firstHalf = kmSplits.slice(0, Math.floor(kmSplits.length / 2));
  const secondHalf = kmSplits.slice(Math.floor(kmSplits.length / 2));
  const firstHalfPace = average(firstHalf.map((split) => split.pace_sec_per_km));
  const secondHalfPace = average(secondHalf.map((split) => split.pace_sec_per_km));
  const hrDrift = average(secondHalf.map((split) => split.avg_hr)) - average(firstHalf.map((split) => split.avg_hr));
  const paceSpread = Math.max(...validPaces) - Math.min(...validPaces);
  const paceStd = standardDeviation(validPaces);

  return [
    {
      label: "Fastest Split",
      primary: fastest ? fastest.split_label : "—",
      secondary: fastest ? formatPace(fastest.pace_sec_per_km) : "—",
      delta: fastest ? `${formatNumber(fastest.avg_hr, 0)} bpm · ${formatNumber(fastest.avg_power, 0)} W` : "—",
    },
    {
      label: "Slowest Split",
      primary: slowest ? slowest.split_label : "—",
      secondary: slowest ? formatPace(slowest.pace_sec_per_km) : "—",
      delta: slowest ? `${formatNumber(slowest.avg_hr, 0)} bpm · ${formatNumber(slowest.avg_power, 0)} W` : "—",
    },
    {
      label: "Split Trend",
      primary: Number.isFinite(firstHalfPace) && Number.isFinite(secondHalfPace)
        ? `${secondHalfPace < firstHalfPace ? "Negative" : "Positive"} split`
        : "—",
      secondary: Number.isFinite(firstHalfPace) ? `First half ${formatPace(firstHalfPace)}` : "—",
      delta: Number.isFinite(secondHalfPace) ? `Second half ${formatPace(secondHalfPace)}` : "—",
    },
    {
      label: "HR Drift",
      primary: Number.isFinite(hrDrift) ? `${formatSigned(hrDrift, 0)} bpm` : "—",
      secondary: `Avg split HR ${formatNumber(average(validHr), 0)} bpm`,
      delta: `Avg split power ${formatNumber(average(validPower), 0)} W`,
    },
    {
      label: "Split Spread",
      primary: Number.isFinite(paceSpread) ? `${formatSignedPaceDelta(paceSpread)}` : "—",
      secondary: `Std dev ${formatNumber(paceStd, 1)} sec/km`,
      delta: `${kmSplits.length} total km splits`,
    },
  ];
}

function derivePauseGapEvents(samples) {
  const events = [];
  let current = null;
  for (const sample of samples) {
    if (sample.interval_type === "pause" || sample.interval_type === "gap") {
      if (!current || current.type !== sample.interval_type) {
        if (current) events.push(finalizePauseGapEvent(current));
        current = {
          type: sample.interval_type,
          startTimestamp: sample.timestamp,
          startMovingElapsed: sample.activity_moving_elapsed_s,
          endTimestamp: sample.timestamp,
          endMovingElapsed: sample.activity_moving_elapsed_s,
          durationSeconds: sample.interval_dt_s || 0,
          count: 1,
        };
      } else {
        current.endTimestamp = sample.timestamp;
        current.endMovingElapsed = sample.activity_moving_elapsed_s;
        current.durationSeconds += sample.interval_dt_s || 0;
        current.count += 1;
      }
    } else if (current) {
      events.push(finalizePauseGapEvent(current));
      current = null;
    }
  }
  if (current) events.push(finalizePauseGapEvent(current));
  return events;
}

function finalizePauseGapEvent(event) {
  return {
    ...event,
    label: event.type === "pause" ? "Pause" : "Gap",
  };
}

function deriveZones(samples, summary) {
  const hrValues = samples.map((sample) => sample.heart_rate_bpm).filter(Number.isFinite);
  const powerValues = samples.map((sample) => sample.power_w).filter(Number.isFinite);
  return {
    heartRate: buildZoneBuckets(hrValues, Number(summary.max_heart_rate || Math.max(...hrValues, 0)), "bpm"),
    power: buildZoneBuckets(powerValues, Number(summary.max_power || Math.max(...powerValues, 0)), "W"),
  };
}

function buildZoneBuckets(values, peak, unit) {
  if (!values.length || !Number.isFinite(peak) || peak <= 0) return [];
  const thresholds = [0.6, 0.7, 0.8, 0.9, 1.01];
  const zones = [
    { label: "Z1", lower: 0.0, upper: thresholds[0] },
    { label: "Z2", lower: thresholds[0], upper: thresholds[1] },
    { label: "Z3", lower: thresholds[1], upper: thresholds[2] },
    { label: "Z4", lower: thresholds[2], upper: thresholds[3] },
    { label: "Z5", lower: thresholds[3], upper: thresholds[4] },
  ];
  zones.forEach((zone) => { zone.count = 0; });

  values.forEach((value) => {
    const ratio = value / peak;
    const zone = zones.find((item) => ratio >= item.lower && ratio < item.upper) || zones[zones.length - 1];
    zone.count += 1;
  });

  return zones.map((zone) => ({
    label: zone.label,
    count: zone.count,
    percent: (zone.count / values.length) * 100,
    range: `${Math.round(zone.lower * peak)}-${Math.round(Math.min(zone.upper, 1) * peak)} ${unit}`,
  }));
}

function average(values) {
  const valid = values.filter(Number.isFinite);
  if (!valid.length) return NaN;
  return valid.reduce((sum, value) => sum + value, 0) / valid.length;
}

function median(values) {
  const valid = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!valid.length) return NaN;
  const mid = Math.floor(valid.length / 2);
  return valid.length % 2 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2;
}

function standardDeviation(values) {
  const valid = values.filter(Number.isFinite);
  if (!valid.length) return NaN;
  const mean = average(valid);
  const variance = average(valid.map((value) => (value - mean) ** 2));
  return Math.sqrt(variance);
}

function percentile(values, p) {
  const valid = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!valid.length) return NaN;
  const idx = (valid.length - 1) * p;
  const lower = Math.floor(idx);
  const upper = Math.ceil(idx);
  if (lower === upper) return valid[lower];
  const weight = idx - lower;
  return valid[lower] * (1 - weight) + valid[upper] * weight;
}

function computeCoverage(samples) {
  const total = samples.length || 1;
  return [
    ["GPS", (sample) => Number.isFinite(sample.lat) && Number.isFinite(sample.lon)],
    ["Heart rate", (sample) => Number.isFinite(sample.heart_rate_bpm)],
    ["Cadence", (sample) => Number.isFinite(sample.cadence_spm)],
    ["Power", (sample) => Number.isFinite(sample.power_w)],
    ["Respiration", (sample) => Number.isFinite(numericValue(sample.respiration_rate))],
    ["Altitude", (sample) => Number.isFinite(sample.altitude_m)],
  ].map(([label, predicate]) => {
    const count = samples.filter(predicate).length;
    return { label, count, percent: (count / total) * 100 };
  });
}

function buildInsights({ summary, samples, kmSplits }) {
  const insights = [];
  const totalDistance = numericValue(summary.total_distance) / 1000;
  const movingTime = numericValue(summary.total_timer_time);
  const elapsedTime = numericValue(summary.total_elapsed_time);
  const pauseTime = Math.max(elapsedTime - movingTime, 0);
  const avgPace = totalDistance > 0 ? movingTime / totalDistance : NaN;
  insights.push({
    title: "Session shape",
    text: `${formatNumber(totalDistance, 2)} km in ${formatDuration(movingTime)} moving time at ${formatPace(avgPace)} average pace, with ${formatDuration(pauseTime)} paused.`,
  });

  if (kmSplits.length >= 2) {
    const firstHalf = average(kmSplits.slice(0, Math.floor(kmSplits.length / 2)).map((split) => split.pace_sec_per_km));
    const secondHalf = average(kmSplits.slice(Math.floor(kmSplits.length / 2)).map((split) => split.pace_sec_per_km));
    const delta = secondHalf - firstHalf;
    insights.push({
      title: "Split trend",
      text: delta < 0
        ? `Second half was faster by ${formatNumber(Math.abs(delta), 1)} sec/km, which indicates a negative split.`
        : `Second half was slower by ${formatNumber(Math.abs(delta), 1)} sec/km, which suggests early pacing was more aggressive.`,
    });
  }

  const powerValues = samples.map((sample) => sample.power_w).filter(Number.isFinite);
  if (powerValues.length) {
    insights.push({
      title: "Power profile",
      text: `Average power sits at ${formatNumber(summary.avg_power, 0)} W with peak ${formatNumber(summary.max_power, 0)} W. The effort looks relatively steady when compared against the split-by-split pace.`,
    });
  }

  const cadenceValues = samples.map((sample) => sample.cadence_spm).filter(Number.isFinite);
  if (cadenceValues.length) {
    insights.push({
      title: "Cadence",
      text: `Displayed cadence is normalized to running steps per minute, with an average near ${formatNumber(summary.avg_cadence ? displayCadence(summary.avg_cadence, summary) : average(cadenceValues), 0)} spm.`,
    });
  }
  return insights;
}

function buildMetrics(activity) {
  const { summary, samples, kmSplits } = activity;
  const totalDistance = numericValue(summary.total_distance);
  const movingTime = numericValue(summary.total_timer_time);
  const elapsedTime = numericValue(summary.total_elapsed_time);
  const pauseTime = Math.max(elapsedTime - movingTime, 0);
  const avgMovingPace = totalDistance ? movingTime / (totalDistance / 1000) : NaN;
  const avgSpeed = totalDistance && movingTime ? (totalDistance / movingTime) * 3.6 : NaN;
  const first = samples[0] || {};
  const last = samples[samples.length - 1] || {};
  return [
    { label: "Distance", value: `${formatNumber(totalDistance / 1000, 2)} km`, subvalue: `${kmSplits.length} derived km splits` },
    { label: "Moving Time", value: formatDuration(movingTime), subvalue: `Pause ${formatDuration(pauseTime)}` },
    { label: "Pace", value: formatPace(avgMovingPace), subvalue: `Avg speed ${formatNumber(avgSpeed, 2)} km/h` },
    { label: "Heart Rate", value: `${formatNumber(summary.avg_heart_rate, 0)} bpm`, subvalue: `Max ${formatNumber(summary.max_heart_rate, 0)} bpm` },
    { label: "Cadence", value: `${formatNumber(displayCadence(summary.avg_cadence, summary), 0)} spm`, subvalue: `Max ${formatNumber(displayCadence(summary.max_cadence, summary), 0)} spm` },
    { label: "Power", value: `${formatNumber(summary.avg_power, 0)} W`, subvalue: `Max ${formatNumber(summary.max_power, 0)} W` },
    { label: "Elevation", value: `+${formatNumber(summary.total_ascent, 0)} m`, subvalue: `-${formatNumber(summary.total_descent, 0)} m` },
    {
      label: "Route",
      value: Number.isFinite(first.lat) && Number.isFinite(first.lon) ? `${first.lat.toFixed(4)}, ${first.lon.toFixed(4)}` : "—",
      subvalue: Number.isFinite(last.lat) && Number.isFinite(last.lon) ? `Finish ${last.lat.toFixed(4)}, ${last.lon.toFixed(4)}` : "No GPS fix",
    },
  ];
}

function buildPauseGapSummary(activity) {
  const pauses = activity.pauseGapEvents.filter((event) => event.type === "pause");
  const gaps = activity.pauseGapEvents.filter((event) => event.type === "gap");
  const totalPaused = pauses.reduce((sum, event) => sum + event.durationSeconds, 0);
  const totalGaps = gaps.reduce((sum, event) => sum + event.durationSeconds, 0);
  const longestPause = pauses.length ? Math.max(...pauses.map((event) => event.durationSeconds)) : NaN;

  return [
    {
      label: "Pause Count",
      primary: String(pauses.length),
      secondary: pauses.length ? `${formatDuration(totalPaused)} total paused` : "No pause intervals detected",
      delta: pauses.length ? `Longest ${formatDuration(longestPause)}` : "—",
    },
    {
      label: "Gap Count",
      primary: String(gaps.length),
      secondary: gaps.length ? `${formatDuration(totalGaps)} wall-clock gap time` : "No discontinuities detected",
      delta: gaps.length ? `${gaps.length} breadcrumb breaks shown` : "—",
    },
    {
      label: "Segmentation",
      primary: `${activity.pauseGapEvents.length} events`,
      secondary: "Moving intervals are used for pace and chart time",
      delta: "Charts and route now expose the same segmentation model",
    },
  ];
}

function toHistoryMeta(activity) {
  return {
    id: activity.id,
    fileName: activity.fileName,
    importedAt: activity.importedAt,
    startTime: activity.summary.start_time || activity.summary.first_sample_timestamp,
    distanceKm: numericValue(activity.summary.total_distance) / 1000,
    paceSecPerKm:
      numericValue(activity.summary.total_distance) > 0
        ? numericValue(activity.summary.total_timer_time) / (numericValue(activity.summary.total_distance) / 1000)
        : NaN,
  };
}

function saveHistoryMeta() {
  const payload = JSON.stringify(state.historyMeta.slice(0, HISTORY_LIMIT));
  try {
    localStorage.setItem(STORAGE_KEY, payload);
  } catch (error) {
    console.warn("Unable to persist history metadata, clearing legacy storage entry.", error);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.setItem(STORAGE_KEY, payload);
    } catch (retryError) {
      console.warn("History metadata will remain in-memory only for this session.", retryError);
      updateStatus("Storage quota full", "History kept only for this session");
    }
  }
}

function loadHistoryMeta() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (activity) =>
        activity &&
        typeof activity.id === "string" &&
        typeof activity.fileName === "string"
    );
  } catch {
    return [];
  }
}

function upsertActivity(activity) {
  state.activities = [activity, ...state.activities.filter((item) => item.fileName !== activity.fileName)].slice(0, HISTORY_LIMIT);
  state.historyMeta = [toHistoryMeta(activity), ...state.historyMeta.filter((item) => item.fileName !== activity.fileName)].slice(0, HISTORY_LIMIT);
  state.currentId = activity.id;
  state.selectedSampleIndex = null;
  state.hoveredSampleIndex = null;
  saveHistoryMeta();
}

function currentActivity() {
  return state.activities.find((activity) => activity.id === state.currentId) || null;
}

function comparisonActivity() {
  return state.activities.find((activity) => activity.id === state.compareId) || null;
}

function selectedSample(activity) {
  if (!activity || !activity.samples.length) return null;
  const index = state.hoveredSampleIndex ?? state.selectedSampleIndex ?? 0;
  return activity.samples[Math.max(0, Math.min(index, activity.samples.length - 1))];
}

function renderHistory() {
  ui.historyList.innerHTML = state.historyMeta.length
    ? state.historyMeta
        .map((activity) => `
          <button class="history-item${activity.id === state.currentId ? " active" : ""}${state.activities.some((item) => item.id === activity.id) ? "" : " archived"}" data-activity-id="${activity.id}" type="button">
            <strong>${activity.fileName}</strong>
            <span>${formatDate(activity.startTime)}</span>
            <span>${formatNumber(activity.distanceKm, 2)} km · ${formatPace(activity.paceSecPerKm)}</span>
            ${state.activities.some((item) => item.id === activity.id) ? `
              <span class="history-actions">
                <button class="mini-button${activity.id === state.compareId ? " active" : ""}" data-compare-id="${activity.id}" type="button">
                  ${activity.id === state.compareId ? "Comparing" : "Compare"}
                </button>
              </span>
            ` : ""}
          </button>
        `)
        .join("")
    : `<div class="empty-state">Imported activities will appear here. Lightweight history is kept in local storage on this machine.</div>`;
}

function renderComparison(primary, secondary) {
  if (!primary || !secondary) {
    ui.comparisonPanel.classList.add("hidden");
    ui.comparisonSummary.innerHTML = "";
    ui.comparisonTable.querySelector("thead").innerHTML = "";
    ui.comparisonTable.querySelector("tbody").innerHTML = "";
    ui.comparisonNote.textContent = "Select another loaded activity from history to compare.";
    return;
  }

  ui.comparisonPanel.classList.remove("hidden");
  ui.comparisonNote.textContent = `${primary.fileName} vs ${secondary.fileName}`;

  const metricRows = [
    {
      label: "Distance",
      primary: `${formatNumber(numericValue(primary.summary.total_distance) / 1000, 2)} km`,
      secondary: `${formatNumber(numericValue(secondary.summary.total_distance) / 1000, 2)} km`,
      delta: `${formatSigned((numericValue(primary.summary.total_distance) - numericValue(secondary.summary.total_distance)) / 1000, 2)} km`,
    },
    {
      label: "Moving Pace",
      primary: formatPace(numericValue(primary.summary.total_timer_time) / (numericValue(primary.summary.total_distance) / 1000)),
      secondary: formatPace(numericValue(secondary.summary.total_timer_time) / (numericValue(secondary.summary.total_distance) / 1000)),
      delta: formatSignedPaceDelta(
        numericValue(primary.summary.total_timer_time) / (numericValue(primary.summary.total_distance) / 1000) -
        numericValue(secondary.summary.total_timer_time) / (numericValue(secondary.summary.total_distance) / 1000)
      ),
    },
    {
      label: "Average HR",
      primary: `${formatNumber(primary.summary.avg_heart_rate, 0)} bpm`,
      secondary: `${formatNumber(secondary.summary.avg_heart_rate, 0)} bpm`,
      delta: `${formatSigned(numericValue(primary.summary.avg_heart_rate) - numericValue(secondary.summary.avg_heart_rate), 0)} bpm`,
    },
    {
      label: "Cadence",
      primary: `${formatNumber(displayCadence(primary.summary.avg_cadence, primary.summary), 0)} spm`,
      secondary: `${formatNumber(displayCadence(secondary.summary.avg_cadence, secondary.summary), 0)} spm`,
      delta: `${formatSigned(displayCadence(primary.summary.avg_cadence, primary.summary) - displayCadence(secondary.summary.avg_cadence, secondary.summary), 0)} spm`,
    },
    {
      label: "Average Power",
      primary: `${formatNumber(primary.summary.avg_power, 0)} W`,
      secondary: `${formatNumber(secondary.summary.avg_power, 0)} W`,
      delta: `${formatSigned(numericValue(primary.summary.avg_power) - numericValue(secondary.summary.avg_power), 0)} W`,
    },
    {
      label: "Calories",
      primary: `${formatNumber(primary.summary.total_calories, 0)}`,
      secondary: `${formatNumber(secondary.summary.total_calories, 0)}`,
      delta: formatSigned(numericValue(primary.summary.total_calories) - numericValue(secondary.summary.total_calories), 0),
    },
  ];

  ui.comparisonSummary.innerHTML = metricRows
    .map((row) => `
      <article class="comparison-card">
        <strong>${row.label}</strong>
        <div class="comparison-values">
          <span><em>Primary</em><b>${row.primary}</b></span>
          <span><em>Compare</em><b>${row.secondary}</b></span>
          <span><em>Delta</em><b>${row.delta}</b></span>
        </div>
      </article>
    `)
    .join("");

  const maxSplits = Math.max(primary.kmSplits.length, secondary.kmSplits.length);
  const rows = Array.from({ length: maxSplits }, (_, index) => ({
    split: `KM ${index + 1}`,
    primary: primary.kmSplits[index] || null,
    secondary: secondary.kmSplits[index] || null,
  }));

  renderSplitTable(
    ui.comparisonTable,
    rows,
    [
      { label: "Split", format: (row) => row.split },
      { label: `${primary.fileName} Pace`, format: (row) => row.primary ? formatPace(row.primary.pace_sec_per_km) : "—" },
      { label: `${secondary.fileName} Pace`, format: (row) => row.secondary ? formatPace(row.secondary.pace_sec_per_km) : "—" },
      {
        label: "Pace Delta",
        format: (row) => row.primary && row.secondary ? formatSignedPaceDelta(row.primary.pace_sec_per_km - row.secondary.pace_sec_per_km) : "—",
      },
      { label: `${primary.fileName} HR`, format: (row) => row.primary ? `${formatNumber(row.primary.avg_hr, 0)} bpm` : "—" },
      { label: `${secondary.fileName} HR`, format: (row) => row.secondary ? `${formatNumber(row.secondary.avg_hr, 0)} bpm` : "—" },
    ],
    "No overlapping kilometer splits to compare."
  );
}

function renderSummaryCards(metrics) {
  ui.summaryGrid.innerHTML = metrics.map((metric) => `
    <article class="summary-card">
      <p class="summary-label">${metric.label}</p>
      <h3 class="summary-value">${metric.value}</h3>
      <p class="summary-subvalue">${metric.subvalue}</p>
    </article>
  `).join("");
}

function renderInsights(insights) {
  ui.insights.innerHTML = insights.map((insight) => `
    <div class="insight-item">
      <strong>${insight.title}</strong>
      <span>${insight.text}</span>
    </div>
  `).join("");
}

function renderCoverage(items) {
  ui.coverage.innerHTML = items.map((item) => `
    <div class="coverage-item">
      <strong>${item.label}</strong>
      <span>${formatNumber(item.percent, 1)}% populated (${item.count} samples)</span>
    </div>
  `).join("");
}

function renderPauseGapSummary(activity) {
  const cards = buildPauseGapSummary(activity);
  ui.pauseGapSummary.innerHTML = cards
    .map(
      (row) => `
        <article class="comparison-card">
          <strong>${row.label}</strong>
          <div class="comparison-values">
            <span><em>Count</em><b>${row.primary}</b></span>
            <span><em>Summary</em><b>${row.secondary}</b></span>
            <span><em>Detail</em><b>${row.delta}</b></span>
          </div>
        </article>
      `
    )
    .join("");
}

function renderSplitAnalysis(activity) {
  ui.splitAnalysis.innerHTML = activity.splitAnalysis.length
    ? activity.splitAnalysis
        .map(
          (row) => `
            <article class="comparison-card">
              <strong>${row.label}</strong>
              <div class="comparison-values">
                <span><em>Headline</em><b>${row.primary}</b></span>
                <span><em>Context</em><b>${row.secondary}</b></span>
                <span><em>Detail</em><b>${row.delta}</b></span>
              </div>
            </article>
          `
        )
        .join("")
    : `<div class="empty-state">Not enough derived kilometer splits for split analysis.</div>`;
}

function renderZones(zones) {
  const renderZoneGroup = (label, rows) => `
    <div class="zone-group">
      <h3>${label}</h3>
      ${rows.length ? rows.map((zone) => `
        <div class="zone-row">
          <span>${zone.label}</span>
          <div class="zone-bar"><i style="width:${zone.percent.toFixed(1)}%"></i></div>
          <strong>${formatNumber(zone.percent, 1)}%</strong>
          <small>${zone.range}</small>
        </div>
      `).join("") : `<div class="empty-state">No ${label.toLowerCase()} data.</div>`}
    </div>
  `;
  ui.zones.innerHTML = renderZoneGroup("Heart Rate Zones", zones.heartRate) + renderZoneGroup("Power Zones", zones.power);
}

function metricColor(value, metric, activity) {
  if (!Number.isFinite(value)) return "#b4b9b0";
  if (metric === "heart_rate") {
    const peak = numericValue(activity.summary.max_heart_rate);
    const ratio = peak > 0 ? value / peak : 0;
    return ratio > 0.9 ? "#d1495b" : ratio > 0.8 ? "#edae49" : "#00798c";
  }
  if (metric === "power") {
    const peak = numericValue(activity.summary.max_power);
    const ratio = peak > 0 ? value / peak : 0;
    return ratio > 0.85 ? "#d1495b" : ratio > 0.7 ? "#edae49" : "#0c7c59";
  }
  if (metric === "elevation") {
    const min = Math.min(...activity.samples.map((sample) => sample.altitude_m).filter(Number.isFinite));
    const max = Math.max(...activity.samples.map((sample) => sample.altitude_m).filter(Number.isFinite));
    const ratio = (value - min) / Math.max(max - min, 1);
    return ratio > 0.66 ? "#8d5524" : ratio > 0.33 ? "#b08968" : "#247ba0";
  }
  if (metric === "pace") {
    return value < 320 ? "#d1495b" : value < 360 ? "#edae49" : "#247ba0";
  }
  return "#247ba0";
}

function renderTrack(activity) {
  const width = 720;
  const height = 420;
  const pad = 32;
  const points = activity.samples.filter(
    (sample) =>
      Number.isFinite(sample.lat) &&
      Number.isFinite(sample.lon) &&
      sample.interval_type !== "pause" &&
      sample.interval_type !== "gap"
  );
  if (points.length < 2) {
    ui.trackSvg.innerHTML = `<text x="24" y="40" fill="#5a695f">No GPS points available in this activity.</text>`;
    return;
  }

  const lats = points.map((point) => point.lat);
  const lons = points.map((point) => point.lon);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const usableWidth = width - pad * 2;
  const usableHeight = height - pad * 2;

  const projected = points.map((point) => {
    const x = pad + ((point.lon - minLon) / Math.max(maxLon - minLon, 1e-9)) * usableWidth;
    const y = height - pad - ((point.lat - minLat) / Math.max(maxLat - minLat, 1e-9)) * usableHeight;
    return { ...point, x, y };
  });

  const colorMetric = state.trackColorMetric;
  const segments = projected.slice(1).map((point, index) => {
    const prev = projected[index];
    if (prev.segment_id !== point.segment_id) {
      return "";
    }
    const rawValue = colorMetric === "pace"
      ? point.pace_sec_per_km
      : colorMetric === "heart_rate"
        ? point.heart_rate_bpm
        : colorMetric === "power"
          ? point.power_w
          : point.altitude_m;
    return `<line x1="${prev.x.toFixed(1)}" y1="${prev.y.toFixed(1)}" x2="${point.x.toFixed(1)}" y2="${point.y.toFixed(1)}" stroke="${metricColor(rawValue, colorMetric, activity)}" stroke-width="4" stroke-linecap="round"></line>`;
  }).join("");

  const selected = selectedSample(activity);
  const selectedPoint = selected ? projected.find((point) => point.index === selected.index) : null;
  const breakMarkers = projected
    .slice(1)
    .filter((point, index) => projected[index].segment_id !== point.segment_id)
    .map((point) => `<circle class="track-break" cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="5"></circle>`)
    .join("");
  ui.trackSvg.innerHTML = `
    <rect x="0" y="0" width="${width}" height="${height}" rx="24" fill="transparent"></rect>
    ${segments}
    ${breakMarkers}
    <circle cx="${projected[0].x.toFixed(1)}" cy="${projected[0].y.toFixed(1)}" r="8" fill="#0c7c59"></circle>
    <circle cx="${projected[projected.length - 1].x.toFixed(1)}" cy="${projected[projected.length - 1].y.toFixed(1)}" r="8" fill="#f25f5c"></circle>
    ${selectedPoint ? `<circle cx="${selectedPoint.x.toFixed(1)}" cy="${selectedPoint.y.toFixed(1)}" r="10" fill="#18231c" stroke="#fff9ed" stroke-width="3"></circle>` : ""}
    ${projected.map((point) => `<circle class="track-hit" data-sample-index="${point.index}" cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="10" fill="transparent"></circle>`).join("")}
  `;
}

function downsample(samples, maxPoints = 200) {
  if (samples.length <= maxPoints) return samples;
  const step = samples.length / maxPoints;
  return Array.from({ length: maxPoints }, (_, index) => samples[Math.floor(index * step)]);
}

function renderLineChart(svg, activity, accessor, color, formatter, label) {
  const samples = downsample(activity.samples)
    .map((sample) => ({ index: sample.index, x: sample.activity_moving_elapsed_s, y: accessor(sample) }))
    .filter((item) => Number.isFinite(item.x) && Number.isFinite(item.y));

  if (samples.length < 2) {
    svg.innerHTML = `<text x="24" y="40" fill="#5a695f">Not enough data for this chart.</text>`;
    return;
  }

  const width = 720;
  const height = 240;
  const pad = { top: 20, right: 20, bottom: 28, left: 46 };
  const minX = Math.min(...samples.map((point) => point.x));
  const maxX = Math.max(...samples.map((point) => point.x));
  const rawY = samples.map((point) => point.y);
  let minY = Math.min(...rawY);
  let maxY = Math.max(...rawY);
  if (label === "Pace" && rawY.length > 8) {
    const p10 = percentile(rawY, 0.1);
    const p90 = percentile(rawY, 0.9);
    if (Number.isFinite(p10) && Number.isFinite(p90) && p90 > p10) {
      minY = p10;
      maxY = p90;
    }
  }
  const xScale = (value) => pad.left + ((value - minX) / Math.max(maxX - minX, 1)) * (width - pad.left - pad.right);
  const yScale = (value) => {
    const clamped = Math.min(Math.max(value, minY), maxY);
    return height - pad.bottom - ((clamped - minY) / Math.max(maxY - minY, 1e-9)) * (height - pad.top - pad.bottom);
  };
  const polyline = samples.map((point) => `${xScale(point.x).toFixed(1)},${yScale(point.y).toFixed(1)}`).join(" ");

  const selected = selectedSample(activity);
  const selectedX = selected ? xScale(selected.activity_moving_elapsed_s).toFixed(1) : null;
  const selectedValue = selected ? accessor(selected) : NaN;
  const selectedY = selected ? yScale(selectedValue).toFixed(1) : null;
  const tooltipX = selected ? Math.min(Math.max(Number(selectedX) + 12, pad.left + 6), width - 170) : null;
  const tooltipY = selected ? Math.max(Number(selectedY) - 56, pad.top + 6) : null;

  const eventMarkers = activity.pauseGapEvents
    .map((event) => {
      const x = xScale(event.startMovingElapsed);
      const cls = event.type === "pause" ? "pause-marker" : "gap-marker";
      return `<line class="${cls}" x1="${x.toFixed(1)}" y1="${pad.top}" x2="${x.toFixed(1)}" y2="${height - pad.bottom}" stroke-width="3"></line>`;
    })
    .join("");

  svg.innerHTML = `
    <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${height - pad.bottom}" stroke="rgba(24,35,28,0.18)"></line>
    <line x1="${pad.left}" y1="${height - pad.bottom}" x2="${width - pad.right}" y2="${height - pad.bottom}" stroke="rgba(24,35,28,0.18)"></line>
    ${eventMarkers}
    <polyline fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" points="${polyline}"></polyline>
    ${selectedX && Number.isFinite(Number(selectedY)) ? `
      <line x1="${selectedX}" y1="${pad.top}" x2="${selectedX}" y2="${height - pad.bottom}" stroke="rgba(24,35,28,0.25)" stroke-dasharray="4 4"></line>
      <circle cx="${selectedX}" cy="${selectedY}" r="6" fill="${color}" stroke="#fff9ed" stroke-width="2"></circle>
      <g class="chart-tooltip">
        <rect x="${tooltipX}" y="${tooltipY}" width="156" height="46" rx="12" fill="rgba(24,35,28,0.92)"></rect>
        <text x="${tooltipX + 12}" y="${tooltipY + 18}" fill="#fff9ed" font-size="12">${label}: ${formatter(selectedValue)}</text>
        <text x="${tooltipX + 12}" y="${tooltipY + 34}" fill="#d7dfd8" font-size="11">${formatDuration(selected.activity_moving_elapsed_s)} · ${formatNumber(selected.distance_m / 1000, 2)} km</text>
      </g>
    ` : ""}
    <text x="${pad.left}" y="${pad.top - 4}" fill="#5a695f" font-size="12">${formatter(maxY)}</text>
    <text x="${pad.left}" y="${height - pad.bottom + 18}" fill="#5a695f" font-size="12">${formatter(minY)}</text>
    <text x="${pad.left}" y="${height - 6}" fill="#5a695f" font-size="12">0:00 moving</text>
    <text x="${width - pad.right - 64}" y="${height - 6}" fill="#5a695f" font-size="12">${formatDuration(maxX)} moving</text>
    ${samples.map((point) => `<rect class="chart-hit" data-sample-index="${point.index}" x="${(xScale(point.x) - 3).toFixed(1)}" y="${pad.top}" width="6" height="${height - pad.top - pad.bottom}" fill="transparent"></rect>`).join("")}
  `;
}

function renderPointDetails(activity) {
  const sample = selectedSample(activity);
  if (!sample) {
    ui.pointDetails.innerHTML = `<div class="empty-state">Select a sample from the track or a chart.</div>`;
    return;
  }
  ui.pointDetails.innerHTML = `
    <div class="detail-card">
      <strong>${formatClock(sample.timestamp)}</strong>
      <span>${formatDate(sample.timestamp)}</span>
    </div>
    <div class="detail-grid">
      <div><small>Distance</small><strong>${formatNumber(sample.distance_m / 1000, 3)} km</strong></div>
      <div><small>Moving Time</small><strong>${formatDuration(sample.activity_moving_elapsed_s)}</strong></div>
      <div><small>Pace</small><strong>${formatPace(sample.pace_sec_per_km)}</strong></div>
      <div><small>State</small><strong>${sample.interval_type}</strong></div>
      <div><small>Heart Rate</small><strong>${formatNumber(sample.heart_rate_bpm, 0)} bpm</strong></div>
      <div><small>Cadence</small><strong>${formatNumber(sample.cadence_spm, 0)} spm</strong></div>
      <div><small>Power</small><strong>${formatNumber(sample.power_w, 0)} W</strong></div>
      <div><small>Altitude</small><strong>${formatNumber(sample.altitude_m, 1)} m</strong></div>
      <div><small>Latitude</small><strong>${Number.isFinite(sample.lat) ? sample.lat.toFixed(5) : "—"}</strong></div>
      <div><small>Longitude</small><strong>${Number.isFinite(sample.lon) ? sample.lon.toFixed(5) : "—"}</strong></div>
    </div>
  `;
}

function renderSplitTable(table, rows, columns, emptyMessage) {
  const thead = table.querySelector("thead");
  const tbody = table.querySelector("tbody");
  thead.innerHTML = `<tr>${columns.map((column) => `<th>${column.label}</th>`).join("")}</tr>`;
  tbody.innerHTML = rows.length
    ? rows.map((row) => `<tr>${columns.map((column) => `<td>${column.format(row)}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${columns.length}" class="empty-state">${emptyMessage}</td></tr>`;
}

function renderKilometerSplits(activity) {
  renderSplitTable(
    ui.kmSplitsTable,
    activity.kmSplits,
    [
      { label: "Split", format: (row) => row.split_label },
      { label: "Time", format: (row) => formatShortDuration(row.duration_s) },
      { label: "Pace", format: (row) => formatPace(row.pace_sec_per_km) },
      { label: "Avg HR", format: (row) => `${formatNumber(row.avg_hr, 0)} bpm` },
      { label: "Avg Cadence", format: (row) => `${formatNumber(row.avg_cadence, 0)} spm` },
      { label: "Avg Power", format: (row) => `${formatNumber(row.avg_power, 0)} W` },
    ],
    "Not enough distance for auto kilometer splits."
  );
}

function renderLaps(activity) {
  renderSplitTable(
    ui.lapsTable,
    activity.laps,
    [
      { label: "Lap", format: (row) => row.lap_number },
      { label: "Start", format: (row) => formatClock(row.start_time) },
      { label: "Distance", format: (row) => `${formatNumber(numericValue(row.total_distance) / 1000, 2)} km` },
      { label: "Time", format: (row) => formatDuration(numericValue(row.total_timer_time)) },
      { label: "Avg HR", format: (row) => `${formatNumber(row.avg_heart_rate, 0)} bpm` },
      { label: "Avg Cadence", format: (row) => `${formatNumber(row.avg_cadence_spm, 0)} spm` },
      { label: "Avg Power", format: (row) => `${formatNumber(row.avg_power, 0)} W` },
    ],
    "No lap data available."
  );
}

function renderSamplesTable(activity) {
  const visible = activity.samples.slice(0, 200);
  const columns = ["timestamp", "distance_m", "pace_sec_per_km", "heart_rate_bpm", "cadence_spm", "power_w", "altitude_m", "lat", "lon"];
  const label = {
    timestamp: "Timestamp",
    distance_m: "Distance (m)",
    pace_sec_per_km: "Pace",
    heart_rate_bpm: "HR",
    cadence_spm: "Cadence",
    power_w: "Power",
    altitude_m: "Altitude",
    lat: "Lat",
    lon: "Lon",
  };
  ui.samplesTable.querySelector("thead").innerHTML = `<tr>${columns.map((column) => `<th>${label[column]}</th>`).join("")}</tr>`;
  ui.samplesTable.querySelector("tbody").innerHTML = visible.map((sample) => `
    <tr class="${sample.index === (state.hoveredSampleIndex ?? state.selectedSampleIndex) ? "selected-row" : ""}">
      <td>${sample.timestamp}</td>
      <td>${formatNumber(sample.distance_m, 1)}</td>
      <td>${formatPace(sample.pace_sec_per_km)}</td>
      <td>${formatNumber(sample.heart_rate_bpm, 0)}</td>
      <td>${formatNumber(sample.cadence_spm, 0)}</td>
      <td>${formatNumber(sample.power_w, 0)}</td>
      <td>${formatNumber(sample.altitude_m, 1)}</td>
      <td>${Number.isFinite(sample.lat) ? sample.lat.toFixed(5) : ""}</td>
      <td>${Number.isFinite(sample.lon) ? sample.lon.toFixed(5) : ""}</td>
    </tr>
  `).join("");
  ui.tableNote.textContent = `Showing the first ${visible.length} rows of ${activity.samples.length}.`;
}

function renderAll() {
  const activity = currentActivity();
  const compare = comparisonActivity();
  renderHistory();
  renderComparison(activity, compare && compare.id !== activity?.id ? compare : null);
  if (!activity) return;
  ui.app.classList.remove("hidden");
  renderSummaryCards(buildMetrics(activity));
  renderPauseGapSummary(activity);
  renderSplitAnalysis(activity);
  renderInsights(activity.insights);
  renderCoverage(activity.coverage);
  renderZones(activity.zones);
  renderTrack(activity);
  renderPointDetails(activity);
  renderLineChart(ui.charts.heartRate, activity, (sample) => sample.heart_rate_bpm, "#d1495b", (value) => `${formatNumber(value, 0)} bpm`, "Heart rate");
  renderLineChart(ui.charts.power, activity, (sample) => sample.power_w, "#0c7c59", (value) => `${formatNumber(value, 0)} W`, "Power");
  renderLineChart(ui.charts.altitude, activity, (sample) => sample.altitude_m, "#247ba0", (value) => `${formatNumber(value, 1)} m`, "Elevation");
  renderLineChart(ui.charts.pace, activity, (sample) => sample.pace_sec_per_km / 60, "#ffb703", (value) => `${formatNumber(value, 2)} min/km`, "Pace");
  renderLineChart(ui.charts.cadence, activity, (sample) => sample.cadence_spm, "#6a4c93", (value) => `${formatNumber(value, 0)} spm`, "Cadence");
  renderKilometerSplits(activity);
  renderLaps(activity);
  renderSamplesTable(activity);
}

async function parseFitFile(file) {
  const buffer = await file.arrayBuffer();
  const parser = new FitParser(buffer);
  return summarize(parser.parse());
}

function updateStatus(text, fileName = "None") {
  ui.statusText.textContent = text;
  ui.fileName.textContent = fileName;
}

async function handleFile(file) {
  updateStatus("Parsing", file.name);
  try {
    const parsed = await parseFitFile(file);
    const activity = enrichActivity(parsed, file.name, "fit");
    upsertActivity(activity);
    renderAll();
    updateStatus("Parsed successfully", file.name);
  } catch (error) {
    console.error(error);
    updateStatus("Parse failed", file.name);
    alert(`Failed to parse FIT file: ${error.message}`);
  }
}

function splitCsvLine(line) {
  const cells = [];
  let current = "";
  let inQuotes = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells;
}

function coerceValue(value) {
  if (value === "") return "";
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : value;
}

function parseCsvPreview(text) {
  const lines = text.trim().split(/\r?\n/);
  const summary = {};
  let index = 0;
  while (index < lines.length && lines[index].startsWith("#")) {
    const parts = splitCsvLine(lines[index]);
    summary[parts[0].replace(/^#\s*/, "")] = parts[1] ?? "";
    index += 1;
  }
  while (index < lines.length && !lines[index].trim()) index += 1;
  const headers = splitCsvLine(lines[index]);
  const samples = lines.slice(index + 1).filter(Boolean).map((line) => {
    const values = splitCsvLine(line);
    return Object.fromEntries(headers.map((header, columnIndex) => [header, coerceValue(values[columnIndex] ?? "")]));
  });
  return { summary, laps: [], samples };
}

function bindInteractiveHandlers() {
  document.addEventListener("click", (event) => {
    const compareButton = event.target.closest("[data-compare-id]");
    if (compareButton) {
      event.preventDefault();
      event.stopPropagation();
      const nextId = compareButton.getAttribute("data-compare-id");
      state.compareId = state.compareId === nextId ? null : nextId;
      renderAll();
      return;
    }

    const historyButton = event.target.closest("[data-activity-id]");
    if (historyButton) {
      const nextId = historyButton.getAttribute("data-activity-id");
      const available = state.activities.some((activity) => activity.id === nextId);
      if (!available) {
        updateStatus("Re-import required", historyButton.querySelector("strong")?.textContent || "Archived activity");
        alert("This activity is listed from local history metadata only. Re-import the FIT file to inspect it again in this browser tab.");
        return;
      }
      state.currentId = nextId;
      state.selectedSampleIndex = null;
      state.hoveredSampleIndex = null;
      renderAll();
      return;
    }

    const point = event.target.closest("[data-sample-index]");
    if (point) {
      state.selectedSampleIndex = Number(point.getAttribute("data-sample-index"));
      renderAll();
    }
  });

  document.addEventListener("mouseover", (event) => {
    const point = event.target.closest("[data-sample-index]");
    if (!point) return;
    state.hoveredSampleIndex = Number(point.getAttribute("data-sample-index"));
    renderAll();
  });

  document.addEventListener("mouseout", (event) => {
    const point = event.target.closest("[data-sample-index]");
    if (!point) return;
    state.hoveredSampleIndex = null;
    renderAll();
  });
}

ui.fileInput.addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (file) handleFile(file);
});

["dragenter", "dragover"].forEach((eventName) => {
  ui.dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    ui.dropzone.classList.add("is-dragover");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  ui.dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    ui.dropzone.classList.remove("is-dragover");
  });
});

ui.dropzone.addEventListener("drop", (event) => {
  const [file] = event.dataTransfer.files;
  if (file) handleFile(file);
});

ui.loadSample.addEventListener("click", async () => {
  updateStatus("Loading preview", "activity_samples.csv");
  const response = await fetch("./activity_samples.csv");
  const text = await response.text();
  const parsed = parseCsvPreview(text);
  const activity = enrichActivity(parsed, "activity_samples.csv", "csv-preview");
  upsertActivity(activity);
  renderAll();
  updateStatus("Preview loaded", "activity_samples.csv");
});

ui.trackMetric.addEventListener("change", (event) => {
  state.trackColorMetric = event.target.value;
  renderAll();
});

bindInteractiveHandlers();
if (state.activities.length) {
  state.currentId = state.activities[0].id;
  renderAll();
}

function formatSigned(value, digits = 1) {
  if (!Number.isFinite(value)) return "—";
  return `${value > 0 ? "+" : ""}${formatNumber(value, digits)}`;
}

function formatSignedPaceDelta(secondsPerKm) {
  if (!Number.isFinite(secondsPerKm)) return "—";
  const prefix = secondsPerKm > 0 ? "+" : "-";
  const abs = Math.abs(secondsPerKm);
  const mins = Math.floor(abs / 60);
  const secs = abs - mins * 60;
  return `${prefix}${mins}:${secs.toFixed(1).padStart(4, "0")}/km`;
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return NaN;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const r = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(a));
}

function groupBy(items, keyFn) {
  const groups = new Map();
  items.forEach((item) => {
    const key = keyFn(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });
  return Array.from(groups.values());
}
