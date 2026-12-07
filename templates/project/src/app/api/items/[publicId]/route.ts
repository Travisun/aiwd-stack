import { NextRequest } from "next/server";
import { AppError } from "@/core/errors";
import { withApi, ok } from "@/lib/http";
import { getItemByPublicId } from "@/lib/example/queries";
import { ItemDtoSchema } from "@/lib/models/example";

/**
 * 公开只读端点：不存在 → 404 not_found；queued/running → result: null。
 */
export const GET = withApi(
  async (_req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => {
    const { publicId } = await ctx.params;
    const item = await getItemByPublicId(publicId);
    if (!item) throw new AppError("Not found", 404, "not_found");
    return ok(ItemDtoSchema.parse(item));
  },
);
