import { createClient, type SdkworkAppClient } from "@sdkwork/news-app-sdk";
import { describe, expect, it, vi } from "vitest";
import { createSdkworkNewsFeedPort } from "../src/index.js";

describe("createSdkworkNewsFeedPort", () => {
  it("sends the visitor's published-list request without stored credentials", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      code: 0,
      data: {
        items: [],
        pageInfo: {
          hasMore: false,
          mode: "cursor",
          nextCursor: null,
          pageSize: 20,
        },
      },
      traceId: "trace-visitor",
    }), {
      headers: { "content-type": "application/json" },
      status: 200,
    }));
    vi.stubGlobal("fetch", fetchMock);

    try {
      const client = createClient({ baseUrl: "https://news.example.test" });
      await createSdkworkNewsFeedPort(client).listFeed({ pageSize: 20 });

      const [, options] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
      const headers = new Headers(options.headers);
      expect(headers.has("Access-Token")).toBe(false);
      expect(headers.has("Authorization")).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("uses the anonymous published list for visitors without collecting or slicing locally", async () => {
    const list = vi.fn(async () => ({
      items: [{
        categoryId: "technology",
        featured: true,
        id: "article-1",
        priority: 1,
        slug: "article-1",
        status: "published" as const,
        summary: "Summary",
        tenantId: "tenant-1",
        title: "Agentic news",
      }],
      pageInfo: { hasMore: true, mode: "cursor", nextCursor: "next-1" },
    }));
    const personalized = vi.fn();
    const client = {
      news: {
        channels: { feed: { list: vi.fn() }, list: vi.fn() },
        favorites: { create: vi.fn(), delete: vi.fn() },
        feed: { personalized: { list: personalized } },
        items: { list },
        search: { list: vi.fn() },
        trending: { list: vi.fn() },
      },
    } as unknown as SdkworkAppClient;

    const page = await createSdkworkNewsFeedPort(client).listFeed({ pageSize: 20 });

    expect(list).toHaveBeenCalledWith({ cursor: undefined, pageSize: 20 });
    expect(personalized).not.toHaveBeenCalled();
    expect(page).toEqual({
      hasMore: true,
      items: [{
        categoryId: "technology",
        featured: true,
        id: "article-1",
        summary: "Summary",
        tags: [],
        title: "Agentic news",
      }],
      nextCursor: "next-1",
    });
  });

  it("keeps using the personalized feed after both session tokens exist", async () => {
    const list = vi.fn(async () => ({
      items: [{
        item: {
          categoryId: "technology",
          featured: true,
          id: "article-1",
          priority: 1,
          slug: "article-1",
          status: "published" as const,
          summary: "Summary",
          tenantId: "tenant-1",
          title: "Agentic news",
        },
        reason: "Matches your interests",
      }],
      pageInfo: { hasMore: true, mode: "cursor", nextCursor: "next-1" },
    }));
    const client = {
      news: {
        channels: { feed: { list: vi.fn() }, list: vi.fn() },
        favorites: { create: vi.fn(), delete: vi.fn() },
        feed: { personalized: { list } },
        items: { list: vi.fn() },
        search: { list: vi.fn() },
        trending: { list: vi.fn() },
      },
    } as unknown as SdkworkAppClient;

    const page = await createSdkworkNewsFeedPort(client, {
      hasAuthenticatedSession: () => true,
    }).listFeed({ pageSize: 20 });

    expect(list).toHaveBeenCalledWith({ cursor: undefined, pageSize: 20 });
    expect(page).toEqual({
      hasMore: true,
      items: [{
        categoryId: "technology",
        featured: true,
        id: "article-1",
        reason: "Matches your interests",
        summary: "Summary",
        tags: [],
        title: "Agentic news",
      }],
      nextCursor: "next-1",
    });
  });

  it("maps detail capabilities through the composed app SDK", async () => {
    const retrieve = vi.fn(async () => ({
      body: "First paragraph.\n\nSecond paragraph.",
      categoryId: "technology",
      featured: false,
      id: "article-1",
      priority: 1,
      slug: "article-1",
      status: "published" as const,
      summary: "Summary",
      tags: ["Agent"],
      tenantId: "tenant-1",
      title: "Agentic news",
      updatedAt: "2026-08-01T00:00:00.000Z",
    }));
    const related = vi.fn(async () => ({
      items: [],
      pageInfo: { hasMore: false, mode: "cursor" },
    }));
    const createFeedback = vi.fn(async () => ({}));
    const createEvent = vi.fn(async () => ({}));
    const client = {
      news: {
        events: { create: createEvent },
        feedback: { create: createFeedback },
        items: { related: { list: related }, retrieve },
      },
    } as unknown as SdkworkAppClient;
    const port = createSdkworkNewsFeedPort(client);

    await expect(port.retrieveArticle("article-1")).resolves.toMatchObject({
      body: "First paragraph.\n\nSecond paragraph.",
      id: "article-1",
      slug: "article-1",
      updatedAt: "2026-08-01T00:00:00.000Z",
    });
    await port.listRelated("article-1", 6);
    await port.createFeedback("article-1", "more_like_this", "useful");
    await port.createEvent({
      eventType: "click",
      itemId: "article-1",
      occurredAt: "2026-08-01T00:00:00.000Z",
    });

    expect(related).toHaveBeenCalledWith("article-1", { pageSize: 6 });
    expect(createFeedback).toHaveBeenCalledWith({
      feedbackType: "more_like_this",
      reason: "useful",
      targetId: "article-1",
      targetType: "item",
    });
    expect(createEvent).toHaveBeenCalledWith({
      eventType: "click",
      itemId: "article-1",
      occurredAt: "2026-08-01T00:00:00.000Z",
    });
  });
});
