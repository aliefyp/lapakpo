import { describe, expect, it } from "vitest";
import {
  addressMapsUrl,
  parsePoint,
  pickupLocation,
  pointColumns,
  pointFromForm,
  pointMapsUrl,
  rowPoint,
} from "./location";

describe("parsePoint", () => {
  it("reads numbers and numeric strings, rounded to six decimals", () => {
    expect(parsePoint("-6.17539412", "106.8271528")).toEqual({
      lat: -6.175394,
      lng: 106.827153,
    });
    expect(parsePoint(-7.25, 112.75)).toEqual({ lat: -7.25, lng: 112.75 });
  });

  it("rejects empty, partial, non-numeric and out-of-range values", () => {
    expect(parsePoint("", "")).toBeNull();
    expect(parsePoint("-6.2", null)).toBeNull();
    expect(parsePoint("abc", "106")).toBeNull();
    expect(parsePoint("91", "106")).toBeNull();
    expect(parsePoint("-6", "181")).toBeNull();
  });
});

describe("form and row helpers", () => {
  it("reads <prefix>_lat/_lng from a form", () => {
    const form = new FormData();
    form.set("address_lat", "-6.2");
    form.set("address_lng", "106.8");
    expect(pointFromForm(form, "address")).toEqual({ lat: -6.2, lng: 106.8 });
    expect(pointFromForm(form, "pickup")).toBeNull();
  });

  it("maps a point to columns and back", () => {
    const cols = pointColumns("pickup", { lat: 1, lng: 2 });
    expect(cols).toEqual({ pickup_lat: 1, pickup_lng: 2 });
    expect(rowPoint(cols, "pickup")).toEqual({ lat: 1, lng: 2 });
    expect(pointColumns("pickup", null)).toEqual({
      pickup_lat: null,
      pickup_lng: null,
    });
    expect(
      rowPoint({ pickup_lat: null, pickup_lng: null }, "pickup"),
    ).toBeNull();
  });
});

describe("maps links", () => {
  it("opens the exact point when there is one", () => {
    expect(pointMapsUrl({ lat: -6.2, lng: 106.8 })).toBe(
      "https://www.google.com/maps/search/?api=1&query=-6.2,106.8",
    );
    expect(addressMapsUrl("Jl. Mawar 1", { lat: -6.2, lng: 106.8 })).toBe(
      "https://www.google.com/maps/search/?api=1&query=-6.2,106.8",
    );
  });

  it("falls back to searching the address text", () => {
    expect(addressMapsUrl("Jl. Mawar 1", null)).toBe(
      "https://www.google.com/maps/search/?api=1&query=Jl.%20Mawar%201",
    );
    expect(addressMapsUrl("  ", null)).toBeNull();
  });
});

describe("pickupLocation", () => {
  const store = {
    pickup_address: "Toko",
    pickup_maps_url: "https://maps.app.goo.gl/lama",
    pickup_lat: null,
    pickup_lng: null,
  };
  const none = {
    pickup_address: null,
    pickup_maps_url: null,
    pickup_lat: null,
    pickup_lng: null,
  };

  it("uses the store unless the PO has its own address", () => {
    expect(pickupLocation(none, store)).toEqual({
      address: "Toko",
      point: null,
      mapsUrl: "https://maps.app.goo.gl/lama",
    });
    expect(
      pickupLocation(
        {
          ...none,
          pickup_address: "Bazar",
          pickup_lat: -6.2,
          pickup_lng: 106.8,
        },
        store,
      ),
    ).toEqual({
      address: "Bazar",
      point: { lat: -6.2, lng: 106.8 },
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=-6.2,106.8",
    });
  });

  it("prefers the point over the old pasted link", () => {
    expect(
      pickupLocation(none, { ...store, pickup_lat: 1, pickup_lng: 2 }).mapsUrl,
    ).toBe("https://www.google.com/maps/search/?api=1&query=1,2");
  });
});
