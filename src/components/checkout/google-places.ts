"use client";
/**
 * Google Places API (New) - Autocomplete Data API (plan 11.2).
 * Australia only, max 5 results, one session token per search, closed when an address is picked.
 * Needs NEXT_PUBLIC_GOOGLE_MAPS_API_KEY (restrict it to your domains in Google Cloud).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ParsedAddress {
  line1: string;
  line2: string;
  suburb: string;
  state: string;
  postcode: string;
}
export interface Suggestion {
  id: string;
  main: string;
  secondary: string;
  resolve: () => Promise<ParsedAddress>;
}

let loading: Promise<any> | null = null;
const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
export const placesEnabled = () => !!KEY;

function loadPlaces(): Promise<any> {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const w = window as any;
    if (w.google?.maps?.importLibrary) return resolve(w.google.maps.importLibrary("places"));
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${KEY}&v=weekly&loading=async&libraries=places`;
    s.async = true;
    s.onerror = () => { loading = null; reject(new Error("Google Maps failed to load")); };
    s.onload = () => resolve(w.google.maps.importLibrary("places"));
    document.head.appendChild(s);
  });
  return loading;
}

let token: any = null;

export async function fetchSuggestions(input: string): Promise<Suggestion[]> {
  const places = await loadPlaces();
  token ??= new places.AutocompleteSessionToken();
  const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input,
    sessionToken: token,
    includedRegionCodes: ["au"],
    includedPrimaryTypes: ["street_address", "premise", "subpremise"],
    language: "en-AU",
  });
  return (suggestions as any[]).slice(0, 5).map((s) => {
    const p = s.placePrediction;
    return {
      id: p.placeId,
      main: p.mainText?.text ?? p.text.text,
      secondary: p.secondaryText?.text ?? "",
      resolve: async () => {
        const place = p.toPlace();
        await place.fetchFields({ fields: ["addressComponents"] }); // ends the billing session
        token = null;
        return parseComponents(place.addressComponents ?? []);
      },
    };
  });
}

function parseComponents(c: any[]): ParsedAddress {
  const get = (t: string, short = false) => {
    const x = c.find((k) => k.types.includes(t));
    return x ? (short ? x.shortText : x.longText) : "";
  };
  const unit = get("subpremise");
  const street = [get("street_number"), get("route")].filter(Boolean).join(" ");
  return {
    line1: unit ? `${unit}/${street}` : street,
    line2: "",
    suburb: get("locality") || get("postal_town") || get("sublocality"),
    state: get("administrative_area_level_1", true),
    postcode: get("postal_code"),
  };
}
