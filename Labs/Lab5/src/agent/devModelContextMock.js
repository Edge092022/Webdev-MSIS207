// Mock `modelContext` CHỈ cho dev (rules 12 #11, 13.4.5): demo/quay video trên trình duyệt chưa có WebMCP.
// Chỉ được nạp qua `if (import.meta.env.DEV) await import(...)` trong main.jsx → bản build không chứa file này.
// Panel viết bằng DOM thuần (không React) để không đụng state app; nội dung output gán bằng textContent.

const PANEL_ID = 'dev-webmcp-panel';

function createMockModelContext(onChange) {
  const tools = new Map();

  return {
    isDevMock: true,
    tools,
    // Spec hiện hành: registerTool(tool, { signal }); signal abort → gỡ tool.
    registerTool(tool, { signal } = {}) {
      if (tools.has(tool.name)) {
        throw new Error(`Tool "${tool.name}" is already registered.`);
      }
      tools.set(tool.name, tool);
      signal?.addEventListener(
        'abort',
        () => {
          if (tools.get(tool.name) === tool) {
            tools.delete(tool.name);
            onChange();
          }
        },
        { once: true },
      );
      onChange();
    },
    // Giống agent gọi tool: client có requestUserInteraction(callback) → trả kết quả callback.
    async callTool(name, params) {
      const tool = tools.get(name);
      if (!tool) throw new Error(`Unknown tool "${name}".`);
      const controller = new AbortController();
      const client = {
        signal: controller.signal,
        requestUserInteraction: async (callback) => callback(),
      };
      return tool.execute(params, client);
    },
  };
}

const EXAMPLE_PARAMS = {
  queryEvidenceTelemetry: { playerTag: 'Himass' },
  compareBanTimeline: { reelId: '<reel _id>' },
  draftCommunityAppeal: { text: 'Please review the handcam sync data for this reel.', playerTag: 'Himass' },
  searchEvidenceClips: { query: 'Himass' },
  sendSupportMessage: { text: 'Hello from the dev WebMCP panel.' },
};

function createPanel(mc) {
  const panel = document.createElement('details');
  panel.id = PANEL_ID;
  panel.style.cssText =
    'position:fixed;left:1rem;bottom:1rem;z-index:20;width:min(26rem,calc(100% - 2rem));max-height:70dvh;overflow:auto;' +
    'padding:0.75rem;border:2px dashed #b45309;border-radius:0.5rem;background:#fffbeb;color:#1c1917;font:14px system-ui,sans-serif;';

  const summary = document.createElement('summary');
  summary.textContent = 'Dev WebMCP mock (not in production)';
  summary.style.cssText = 'min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600;';

  const label = (text, control) => {
    const wrapper = document.createElement('label');
    wrapper.style.cssText = 'display:block;margin-top:0.5rem;font-weight:600;';
    wrapper.append(text, control);
    control.style.cssText = 'display:block;width:100%;margin-top:0.25rem;min-height:44px;font:13px ui-monospace,monospace;';
    return wrapper;
  };

  const select = document.createElement('select');
  const params = document.createElement('textarea');
  params.rows = 4;
  const run = document.createElement('button');
  run.type = 'button';
  run.textContent = 'Run tool';
  run.style.cssText = 'margin-top:0.5rem;min-width:44px;min-height:44px;padding:0 1rem;font:inherit;cursor:pointer;';
  const output = document.createElement('pre');
  output.setAttribute('aria-live', 'polite');
  output.style.cssText = 'white-space:pre-wrap;word-break:break-word;font:12px ui-monospace,monospace;margin:0.5rem 0 0;';

  const fillExample = () => {
    params.value = JSON.stringify(EXAMPLE_PARAMS[select.value] ?? {}, null, 2);
  };
  select.addEventListener('change', fillExample);

  run.addEventListener('click', async () => {
    output.textContent = 'Running…';
    try {
      const input = params.value.trim() ? JSON.parse(params.value) : {};
      const result = await mc.callTool(select.value, input);
      output.textContent = JSON.stringify(result, null, 2);
    } catch (error) {
      output.textContent = `Error: ${error?.issues ? JSON.stringify(error.issues, null, 2) : error?.message}`;
    }
  });

  panel.append(summary, label('Tool', select), label('Params (JSON)', params), run, output);
  document.body.append(panel);

  return function renderToolList() {
    const previous = select.value;
    select.replaceChildren(
      ...[...mc.tools.values()].map((tool) => {
        const option = document.createElement('option');
        option.value = tool.name;
        const readOnly = tool.annotations?.readOnlyHint ?? tool.readOnlyHint;
        option.textContent = `${tool.name}${readOnly ? ' (read-only)' : ' (asks consent)'}`;
        return option;
      }),
    );
    if (mc.tools.has(previous)) {
      select.value = previous;
    } else {
      fillExample();
    }
  };
}

export function installDevModelContext() {
  // Trình duyệt đã có WebMCP thật → không ghi đè.
  if (document.modelContext ?? navigator.modelContext) return;

  let render = () => {};
  const mc = createMockModelContext(() => render());
  Object.defineProperty(document, 'modelContext', { value: mc, configurable: true });
  render = createPanel(mc);
  render();
  console.info('[dev] WebMCP mock installed on document.modelContext (dev build only).');
}
