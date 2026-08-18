import test from "node:test";
import assert from "node:assert/strict";
import { combinedRiskIndex,exposurePerKm } from "../lib/safety/normalizeRisk.ts";

test("same exposure over a longer route has lower density",()=>{assert.equal(exposurePerKm(10,1),10);assert.equal(exposurePerKm(10,5),2);});
test("proportional exposure and length have equal density",()=>{assert.equal(exposurePerKm(5,1),exposurePerKm(25,5));});
test("a local hotspot raises risk at equal density",()=>{const even=combinedRiskIndex(10,2,20,10);const hotspot=combinedRiskIndex(10,9,20,10);assert.ok(hotspot>even);});
