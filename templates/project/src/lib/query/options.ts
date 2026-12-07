"use client";

import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { getJson, postJson } from "@/lib/client/api";

/**
 * queryKeys 工厂 + apiQueryOptions（读取单源用法）：
 * useQuery(apiQueryOptions({ queryKey, url, schema })) —— 组件内禁止裸 fetch。
 */

/** queryKeys 工厂：所有查询键在此集中命名，避免字符串散落 */
export const queryKeys = {
  example: (id: string) => ["example", id] as const,
} as const;

export function apiQueryOptions<S extends z.ZodType>(args: {
  queryKey: readonly unknown[];
  url: string;
  schema: S;
  refetchInterval?: number | false;
}) {
  return queryOptions({
    queryKey: args.queryKey,
    queryFn: () => getJson(args.url, args.schema),
    refetchInterval: args.refetchInterval ?? false,
  });
}

export function apiPostOptions<S extends z.ZodType>(args: { url: string; schema: S }) {
  return {
    post: (payload: unknown) => postJson(args.url, payload, args.schema),
  };
}
