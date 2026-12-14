import ChecklistTool from "@editorjs/checklist";
import DelimiterTool from "@editorjs/delimiter";
import EmbedTool from "@editorjs/embed";
import HeaderTool from "@editorjs/header";
import NestedListTool from "@editorjs/nested-list";
import ParagraphTool from "@editorjs/paragraph";
import QuoteTool from "@editorjs/quote";
import Table from "@editorjs/table";
import UnderlineTool from "@editorjs/underline";
import CodeTool from "@editorjs/code";
import RawTool from "@editorjs/raw";
import ToggleBlock from "editorjs-toggle-block";
import StrikethroughTool from "@itech-indrustries/editorjs-strikethrough";
import { Alignment } from './alignment';
import { AttachesTool, ImageTool } from "./plugins";

import RelationBlockTool from "./tools/relation-block";
import type { RelationReference } from "./types";

const INLINE_TOOLBAR = ["bold", "italic", "strikethrough", "underline"];

export type UploaderConfig = {
  addTokenToURL: (url: string, token: string) => string;
  baseURL: string | undefined;
  setFileHandler: (handler: any) => void;
  setCurrentPreview?: (url: string) => void;
  getUploadFieldElement: () => any;
};

export default function getTools(
  uploaderConfig: UploaderConfig | null,
  selection: Array<string>,
  haveFilesAccess: boolean,
  m2aRelation: RelationReference | null = null,
  isRelationsLocked: () => boolean = () => false,
  showRelationToolbox = true,
): Record<string, object> {
  const tools: Record<string, any> = {};
  const inlineToolbar = INLINE_TOOLBAR.filter(
    (toolName) => toolName === "bold" || toolName === "italic" || selection.includes(toolName)
  );
  if (selection.includes("hyperlink")) inlineToolbar.push("link");
  const fileRequiresTools = ["attaches", "image"];

  const defaults: Record<string, any> = {
    relationBlock: {
      class: RelationBlockTool,
      toolbox: showRelationToolbox ? undefined : false,
      tunes: showRelationToolbox ? undefined : false,
      inlineToolbar: false,
      config: {
        getAllowedCollections: () => m2aRelation?.allowedCollections.value ?? [],
        isRelationsLocked,
        getDisplayItems: () => m2aRelation?.displayItems.value ?? [],
        getFetchState: () => m2aRelation?.fetchState.value ?? 'idle',
        getTemplates: () => m2aRelation?.templates?.value ?? {},
        getRelationInfo: () => m2aRelation?.relationInfo.value ?? undefined,
        getJunctionCollection: () => m2aRelation?.relationInfo.value?.junctionCollection?.collection ?? '',
        createItem: (collection: string) => m2aRelation?.createItem(collection),
        editItem: (item: any) => m2aRelation?.editItem(item),
        removeItem: (item: any) => m2aRelation?.remove(item),
        setSelectingFrom: (collection: string) => { if (m2aRelation) m2aRelation.selectingFrom.value = collection; },
      },
    },
    header: {
      class: HeaderTool,
      shortcut: "CMD+SHIFT+H",
      inlineToolbar,
    },
    list: {
      class: NestedListTool,
      inlineToolbar: false,
      shortcut: "CMD+SHIFT+1",
    },
    nestedlist: {
      class: NestedListTool,
      inlineToolbar,
      shortcut: "CMD+SHIFT+L",
      config: {
        defaultStyle: "unordered",
      },
    },
    embed: {
      class: EmbedTool,
      inlineToolbar,
      config: {
        services: {
          datawrapper: {
            regex: /https?:\/\/datawrapper.dwcdn.net\/([^\/\?\&]*)\/([0-9]*)\/?/,
            embedUrl: "https://datawrapper.dwcdn.net/<%= remote_id %>",
            html: '<iframe width="100%" height="668" style="margin: 0 auto;" frameborder="0" scrolling="no" allowtransparency="true"></iframe>',
            height: 668,
            id: (ids: any) => ids.join("/"),
          },
          flourish: {
            regex: /https?:\/\/public.flourish.studio\/visualisation\/([0-9]*)\/?/,
            embedUrl: "https://public.flourish.studio/visualisation/<%= remote_id %>/",
            html: '<iframe frameborder="0" scrolling="no" height="575" width="700" style="width:100%;" title="Interactive or visual content"></iframe>',
            height: 600,
            id: (ids: any) => ids.join("/"),
          },
          kalshi: {
            regex: /^https:\/\/widgets\.kalshi\.com\/external-widgets\/events\/(.*)/,
            embedUrl: "https://widgets.kalshi.com/external-widgets/events/<%= remote_id %>",
            html: '<iframe width="488px" height="196px" style="border:0; min-height:300px;"></iframe>',
            height: 600,
            id: (groups: any) => groups.join("/"),
          },
        },
      },
    },
    paragraph: {
      class: ParagraphTool,
      inlineToolbar,
    },
    code: {
      class: CodeTool,
    },
    raw: {
      class: RawTool,
    },
    underline: {
      class: UnderlineTool,
      shortcut: "CMD+SHIFT+U",
    },
    table: {
      class: Table,
      inlineToolbar,
    },
    quote: {
      class: QuoteTool,
      inlineToolbar,
      shortcut: "CMD+SHIFT+O",
    },
    strikethrough: {
      class: StrikethroughTool,
    },
    delimiter: {
      class: DelimiterTool,
    },
    checklist: {
      class: ChecklistTool,
      inlineToolbar,
    },
    image: {
      class: ImageTool,
      config: {
        uploader: uploaderConfig,
      },
    },
    attaches: {
      class: AttachesTool,
      config: {
        uploader: uploaderConfig,
      },
    },
    toggle: {
      class: ToggleBlock,
      inlineToolbar,
    },
    alignment: {
      class: Alignment,
    },
  };

  for (const toolName of selection) {
    if (!haveFilesAccess && fileRequiresTools.includes(toolName)) continue;

    if (toolName in defaults) {
      tools[toolName] = defaults[toolName];
    }
  }

  // Add alignment to all tools that support it if it's enabled.
  // editor.js tools means we need to already declare alignment in the tools object before we can assign it to other tools.
  if ("alignment" in tools) {
    if ("paragraph" in tools) {
      tools["paragraph"].tunes = ["alignment"];
    }

    if ("header" in tools) {
      tools["header"].tunes = ["alignment"];
    }

    if ("quote" in tools) {
      tools["quote"].tunes = ["alignment"];
    }
  }

  return tools;
}
