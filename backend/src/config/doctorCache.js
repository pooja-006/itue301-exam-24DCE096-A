import NodeCache from "node-cache";

export const DOCTORS_CACHE_KEY = "doctors:all";

const doctorCache = new NodeCache({ stdTTL: 60 });

export default doctorCache;
