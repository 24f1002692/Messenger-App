import { parsePhoneNumberFromString } from "libphonenumber-js";
import { config } from "../config.js";

// "98765 43210", "+91 98765-43210", "09876543210" -> "+919876543210". Returns null if invalid.
export function normalizePhone(raw){
    const parsed = parsePhoneNumberFromString(raw, { defaultCountry: config.defaultPhoneCountry, extract: false });
    return parsed?.isValid() ? parsed.number : null;
}
