// Based on https://github.com/directus/directus/blob/main/app/src/utils/fetch-all.ts

// [START] different from original
// import api from '@/api';
// useApi/useStores must NOT be called inside async functions (outside component setup).
// Instead, accept the pre-captured api instance and serverInfo as parameters.
import { useApi, useStores } from "@directus/extensions-sdk";
// [END] different from original
import { cloneDeep, set } from "lodash";

// Call this during component setup to get a bound fetchAll that uses the
// captured api instance — safe to call from async contexts later.
export function useFetchAll() {
    const api = useApi();
    const { useServerStore } = useStores();
    const { info } = useServerStore();

    return async function fetchAll<T = unknown>(
        url: Parameters<(any)["get"]>[0],
        config: Parameters<any["get"]>[1] = {},
        limit = Infinity
    ): Promise<T[]> {
        let page = 1;
        let hasMore = true;

        if (!info.queryLimit || info.queryLimit?.max === -1) {
            set(config, "params.limit", -1);
            const { data } = await api.get(url, config);
            return data.data as T[];
        }

        const pageSize = info.queryLimit!.max;
        const result = [] as T[];

        while (result.length < limit && hasMore === true) {
            const configWithPagination = cloneDeep(config);
            set(configWithPagination, "params.page", page);
            set(configWithPagination, "params.limit", pageSize);

            const { data } = await api.get(url, configWithPagination);

            if (data.data.length === 0) {
                hasMore = false;
            } else {
                result.push(...data.data);
            }

            page++;
        }

        if (Number.isFinite(limit)) {
            return result.slice(0, limit);
        }

        return result;
    };
}
