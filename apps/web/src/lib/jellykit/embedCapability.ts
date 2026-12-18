/**
 * The kit embed capability — `jellykit.embed.run.v1`.
 *
 * One capability that reaches the whole EagleKit vocabulary through the embed
 * bridge: the model names a tool id, we resolve it through the registry's
 * `kitEmbed` allowlist (written by the JIT from the bundled catalog — never
 * from model output), mount that one tool page same-origin, and hand back
 * what the page produced. Tools with a host module never come through here —
 * they execute directly in the JIT; this is the honest road for the rest.
 */
import type { CapabilityManifest } from '@eagle/contracts';
import { resolveMediaFile, type FileResolver } from '../fileResolver';
import { runKitTool } from './kitEmbed';

export function kitEmbedCap(
  get: (id: string) => CapabilityManifest | undefined,
  resolveFile: FileResolver,
): CapabilityManifest {
  return {
    id: 'jellykit.embed.run.v1',
    version: '0.2.0',
    description:
      'Run any EagleKit tool that has no headless host inside the embedded EagleKit app (same-origin iframe bridge). ' +
      'Pass toolId (a jellykit.<category>.<slug> id), plus text and/or fileRef and option values. ' +
      'Check the tool\'s own capability first — many jellykit tools execute headlessly without the embed.',
    category: 'remote',
    tags: ['jellykit', 'eaglekit', 'embed', 'bridge'],
    inputSchema: {
      type: 'object',
      properties: {
        toolId: { type: 'string', description: 'the jellykit.* capability id to run, e.g. jellykit.text.word-counter' },
        text: { type: 'string', description: 'text input for text tools' },
        fileRef: { type: 'string', description: 'file reference from get_workspace_state; defaults to the active media' },
        values: { type: 'object', description: 'option values for the tool, keyed by its input schema field names' },
      },
      required: ['toolId'],
    },
    outputSchema: { type: 'object' },
    accepts: ['*'],
    produces: ['*'],
    executionTarget: 'browser-main',
    deterministic: false,
    cacheable: false,
    effects: 'none',
    timeoutMs: 65000,
    async execute(input, ctx) {
      const raw = (input ?? {}) as Record<string, unknown>;
      const toolId = typeof raw.toolId === 'string' ? raw.toolId : '';
      const manifest = get(toolId) ?? get(`${toolId}.v1`);
      const embed = manifest?.kitEmbed;
      // The allowlist is the pair: the registry's kitEmbed field AND the id
      // actually naming that tool — a manifest for a different id never runs.
      if (!embed || (manifest.id !== toolId && manifest.id !== `${toolId}.v1`)) {
        throw Object.assign(
          new Error(`"${toolId || '(missing toolId)'}" is not an EagleKit tool in this build's allowlist — list tools instead of guessing ids (E_KIT_UNKNOWN)`),
          { code: 'E_KIT_UNKNOWN', recoverable: false },
        );
      }
      let files: File[] = [];
      if (raw.file !== undefined || raw.fileRef !== undefined) {
        files = [resolveMediaFile(raw, resolveFile)];
      }
      const output = await runKitTool({
        category: embed.category,
        slug: embed.slug,
        text: typeof raw.text === 'string' ? raw.text : undefined,
        values: (raw.values ?? {}) as Record<string, unknown>,
        files,
        signal: ctx?.signal,
        timeoutMs: 60000,
      });
      return {
        tool: toolId,
        text: output.text ?? null,
        readout: output.readout ?? null,
        files: output.files.map((f) => ({
          name: f.name,
          type: f.type,
          size: f.size,
          url: URL.createObjectURL(f), // the house convention: produced files surface as object URLs
        })),
      };
    },
    async validate(output) {
      return { valid: output !== undefined && output !== null, validator: 'jellykit.embed' };
    },
  };
}
