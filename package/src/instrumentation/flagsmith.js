import { recordEvaluation, recordIdentity } from "./collector.js";

export function instrumentFlagsmith(flagsmith) {
  if (flagsmith.__flagchronicleInstrumented) return;

  flagsmith.__flagchronicleInstrumented = true;

  const originalHasFeature = flagsmith.hasFeature;
  const originalGetValue = flagsmith.getValue;
  const originalIdentify = flagsmith.identify;

  flagsmith.hasFeature = function (name) {
    const result = originalHasFeature.call(this, name);

    recordEvaluation(name, "feature", result);

    return result;
  };

  flagsmith.getValue = function (name) {
    const result = originalGetValue.call(this, name);
    const flag = this.getAllFlags?.()[name];

    recordEvaluation(name, "value", result, {
      enabled: flag?.enabled,
    });

    return result;
  };
  flagsmith.identify = function (identifier, traits) {
    recordIdentity(identifier, traits ?? {});

    return originalIdentify.call(this, identifier, traits);
  };
}
