export function repositoryProxy(repository, ttlMs = 15000) {
  const cache = new Map();
  return new Proxy(repository, {
    get(target, prop) {
      if (typeof target[prop] !== "function") return target[prop];
      return async (...args) => {
        const key = `${String(prop)}:${JSON.stringify(args)}`;
        const hit = cache.get(key);
        if (hit && hit.expires > Date.now()) return hit.value;
        const value = await target[prop](...args);
        cache.set(key, { value, expires: Date.now() + ttlMs });
        return value;
      };
    }
  });
}
