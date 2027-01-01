import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import type { NewsFeedService } from "@sdkwork/news-feed-service";
import { createDemoNewsCommentsService } from "@sdkwork/news-comments-service";
import { NewsH5News } from "../src/index.js";

afterEach(() => {
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${window.location.search}`,
  );
});

function createService(): NewsFeedService {
  return {
    getArticle: vi.fn(async (itemId) => ({
      body: "真实 SDK 正文第一段。\n\n真实 SDK 正文第二段。",
      categoryId: "technology",
      featured: true,
      id: itemId,
      slug: itemId,
      summary: "真实 SDK 摘要",
      tags: ["Agent"],
      title: "真实 SDK 新闻",
    })),
    listChannels: vi.fn(async () => [{ id: "technology", title: "科技" }]),
    listFeed: vi.fn(async () => ({
      hasMore: false,
      items: [{
        categoryId: "technology",
        featured: true,
        id: "item-1",
        summary: "真实 SDK 摘要",
        tags: [],
        title: "真实 SDK 新闻",
      }],
    })),
    listRelated: vi.fn(async () => ({ hasMore: false, items: [] })),
    listTrending: vi.fn(async () => ({ hasMore: false, items: [] })),
    recordEvent: vi.fn(async () => undefined),
    setFavorite: vi.fn(async () => undefined),
    submitFeedback: vi.fn(async () => undefined),
  };
}

describe("NewsH5News production state", () => {
  it("fails closed without an injected service", () => {
    render(<NewsH5News demoMode={false} />);
    expect(screen.getByText("新闻服务未连接")).toBeInTheDocument();
    expect(screen.getByText("新闻服务暂时无法连接，请稍后重试。"))
      .toBeInTheDocument();
    expect(screen.queryByText("从信息流到智能体：新闻阅读正在发生结构性变化")).not.toBeInTheDocument();
  });

  it("renders SDK data and delegates favorite commands", async () => {
    const service = createService();
    render(<NewsH5News service={service} />);
    expect(await screen.findByText("真实 SDK 新闻")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "收藏 真实 SDK 新闻" }));
    await waitFor(() => expect(service.setFavorite).toHaveBeenCalledWith("item-1", true));
  });

  it("opens an injected story detail and returns to the feed", async () => {
    const service = createService();
    render(<NewsH5News service={service} />);
    expect(await screen.findByText("真实 SDK 新闻")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "阅读 真实 SDK 新闻" }));

    expect(await screen.findByRole("heading", { level: 1, name: "真实 SDK 新闻" })).toBeInTheDocument();
    expect(screen.getByText("真实 SDK 摘要")).toBeInTheDocument();
    expect(screen.getByText("真实 SDK 正文第一段。")).toBeInTheDocument();
    expect(service.getArticle).toHaveBeenCalledWith("item-1");
    fireEvent.click(screen.getByRole("button", { name: "返回新闻列表" }));
    expect(screen.getByRole("heading", { level: 3, name: "真实 SDK 新闻" })).toBeInTheDocument();
  });

  it("keeps showcase content behind explicit demo mode", () => {
    render(<NewsH5News demoMode />);
    expect(screen.getByText("从信息流到智能体：新闻阅读正在发生结构性变化")).toBeInTheDocument();
  });

  it("filters showcase content by category", () => {
    render(<NewsH5News demoMode />);

    fireEvent.click(screen.getByRole("button", { name: "科技" }));

    expect(screen.getByText("科技频道")).toBeInTheDocument();
    expect(screen.getByText("AI Agent 开始进入企业核心工作流，评估标准正在改变")).toBeInTheDocument();
    expect(screen.queryByText("资金面延续宽松，市场关注下一阶段政策信号")).not.toBeInTheDocument();
    expect(screen.queryByText("从信息流到智能体：新闻阅读正在发生结构性变化")).not.toBeInTheDocument();
  });

  it("opens search on its own route, submits, and restores the showcase feed", () => {
    const onSecondaryPageChange = vi.fn();
    render(
      <NewsH5News
        demoMode
        onSecondaryPageChange={onSecondaryPageChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "搜索新闻" }));
    expect(screen.getByRole("heading", { name: "热门话题" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "新闻分类" }))
      .not.toBeInTheDocument();
    expect(onSecondaryPageChange).toHaveBeenCalledWith(true);

    fireEvent.change(screen.getByRole("textbox", { name: "搜索新闻" }), {
      target: { value: "供应链" },
    });
    fireEvent.click(screen.getByRole("button", { name: "搜索" }));

    expect(screen.getByText("“供应链”的结果")).toBeInTheDocument();
    expect(screen.getByText("全球供应链继续区域化，制造企业重新校准库存策略")).toBeInTheDocument();
    expect(screen.queryByText("AI Agent 开始进入企业核心工作流，评估标准正在改变")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", {
      name: "阅读 全球供应链继续区域化，制造企业重新校准库存策略",
    }));
    expect(screen.getByRole("heading", {
      level: 1,
      name: "全球供应链继续区域化，制造企业重新校准库存策略",
    })).toBeInTheDocument();
    expect(onSecondaryPageChange).toHaveBeenLastCalledWith(true);

    fireEvent.click(screen.getByRole("button", { name: "返回新闻列表" }));
    expect(screen.getByText("“供应链”的结果")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "清除搜索" })).toBeInTheDocument();
    expect(onSecondaryPageChange).toHaveBeenLastCalledWith(true);

    fireEvent.click(screen.getByRole("button", { name: "返回新闻列表" }));
    expect(screen.getByRole("navigation", { name: "新闻分类" })).toBeInTheDocument();
    expect(onSecondaryPageChange).toHaveBeenLastCalledWith(false);
  });

  it("queries the injected service from the dedicated route without changing the home feed", async () => {
    const service = createService();
    render(<NewsH5News service={service} />);
    expect(await screen.findByText("真实 SDK 新闻")).toBeInTheDocument();
    expect(service.listFeed).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "搜索新闻" }));
    fireEvent.change(screen.getByRole("textbox", { name: "搜索新闻" }), {
      target: { value: "  真实 SDK  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "搜索" }));

    expect(await screen.findByText("“真实 SDK”的结果")).toBeInTheDocument();
    expect(service.listFeed).toHaveBeenLastCalledWith({
      pageSize: 20,
      q: "真实 SDK",
    });
    expect(service.listFeed).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole("button", { name: "返回新闻列表" }));
    expect(await screen.findByRole("heading", {
      level: 3,
      name: "真实 SDK 新闻",
    })).toBeInTheDocument();
  });

  it("opens a showcase story detail and restores the tab bar state", () => {
    const onSecondaryPageChange = vi.fn();
    render(<NewsH5News demoMode onSecondaryPageChange={onSecondaryPageChange} />);

    fireEvent.click(screen.getByRole("button", {
      name: "阅读 AI Agent 开始进入企业核心工作流，评估标准正在改变",
    }));

    expect(screen.getByRole("heading", {
      level: 1,
      name: "AI Agent 开始进入企业核心工作流，评估标准正在改变",
    })).toBeInTheDocument();
    expect(screen.getByText("智能摘要")).toBeInTheDocument();
    expect(onSecondaryPageChange).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole("button", { name: "返回新闻列表" }));

    expect(screen.getByText("最新动态")).toBeInTheDocument();
    expect(onSecondaryPageChange).toHaveBeenLastCalledWith(false);
  });

  it("persists article like and favorite through comments engagement", async () => {
    const commentsService = createDemoNewsCommentsService();
    render(
      <NewsH5News demoMode commentsService={commentsService} />,
    );

    fireEvent.click(screen.getByRole("button", {
      name: /阅读 从信息流到智能体/,
    }));
    const likeButton = (
      await screen.findAllByRole("button", { name: "点赞新闻" })
    )[0]!;
    fireEvent.click(likeButton);
    await waitFor(() => {
      expect(
        screen.getAllByRole("button", { name: "取消点赞" }).length,
      ).toBeGreaterThan(0);
    });
    expect(screen.getAllByText("357").length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole("button", { name: "收藏新闻" })[0]!);
    await waitFor(() => {
      expect(
        screen.getAllByRole("button", { name: "取消收藏" }).length,
      ).toBeGreaterThan(0);
    });
  });

  it("supports feedback, sharing, and related-story navigation in showcase detail", async () => {
    const shareArticle = vi.fn(async () => undefined);
    render(<NewsH5News demoMode shareArticle={shareArticle} />);

    fireEvent.click(screen.getByRole("button", {
      name: "阅读 AI Agent 开始进入企业核心工作流，评估标准正在改变",
    }));

    fireEvent.click(screen.getByRole("button", { name: "更多此类" }));
    expect(await screen.findByText("已记录，将推荐更多此类内容")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "分享新闻" }));
    await waitFor(() => expect(shareArticle).toHaveBeenCalledWith({
      text: "从单次回答走向长期执行后，可靠性、权限边界和可观察性成为采购决策的核心。",
      title: "AI Agent 开始进入企业核心工作流，评估标准正在改变",
    }));

    fireEvent.click(screen.getByRole("button", {
      name: /从信息流到智能体：新闻阅读正在发生结构性变化/u,
    }));
    expect(screen.getByRole("heading", {
      level: 1,
      name: "从信息流到智能体：新闻阅读正在发生结构性变化",
    })).toBeInTheDocument();
  });

  it("loads the next feed page and surfaces favorite failures", async () => {
    const service = createService();
    service.listFeed = vi.fn()
      .mockResolvedValueOnce({
        hasMore: true,
        items: [{
          categoryId: "technology",
          featured: false,
          id: "item-1",
          summary: "第一页",
          tags: [],
          title: "第一页新闻",
        }],
        nextCursor: "cursor-1",
      })
      .mockResolvedValueOnce({
        hasMore: false,
        items: [{
          categoryId: "technology",
          featured: false,
          id: "item-2",
          summary: "第二页",
          tags: [],
          title: "第二页新闻",
        }],
      });
    service.setFavorite = vi.fn(async () => {
      throw new Error("favorite failed");
    });
    render(<NewsH5News service={service} />);
    expect(await screen.findByText("第一页新闻")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "加载更多" }));
    expect(await screen.findByText("第二页新闻")).toBeInTheDocument();
    expect(service.listFeed).toHaveBeenLastCalledWith(expect.objectContaining({
      cursor: "cursor-1",
      pageSize: 20,
    }));
    fireEvent.click(screen.getByRole("button", { name: "收藏 第二页新闻" }));
    expect(await screen.findByText("收藏失败，请重试")).toBeInTheDocument();
  });

});
