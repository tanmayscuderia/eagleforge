/**
 * Unit — UI primitives render the approved vocabulary (SSR, no DOM needed).
 */
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Badge,
  Bar,
  Button,
  Card,
  Chip,
  Ring,
  Row,
  SegmentedControl,
  Slider,
  SplitHandle,
  Stat,
  Table,
} from './primitives';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('UI primitives (PRIM)', () => {
  it('PRIM-01: Card renders the bento tile; tint sets --card-tint', () => {
    const out = html(<Card tint="money" data-testid="c">x</Card>);
    expect(out).toContain('eagle-card');
    expect(out).toContain('eagle-tint');
    expect(out).toContain('--card-tint:var(--tint-money)');
    expect(out).not.toContain('eagle-card-strong');
    expect(html(<Card strong hover />)).toContain('eagle-card-strong');
  });

  it('PRIM-02: Badge tones carry fixed semantic colors', () => {
    expect(html(<Badge tone="ok">V</Badge>)).toContain('text-ok');
    expect(html(<Badge tone="warn">W</Badge>)).toContain('text-warn');
    expect(html(<Badge tone="danger">F</Badge>)).toContain('text-danger');
    expect(html(<Badge>N</Badge>)).toContain('text-muted');
  });

  it('PRIM-03: Button variant/size vocabulary; type defaults to button', () => {
    const out = html(<Button variant="ghost" size="sm">Go</Button>);
    expect(out).toContain('eagle-btn-ghost');
    expect(out).toContain('px-3');
    expect(out).toContain('type="button"');
    expect(html(<Button type="submit">S</Button>)).toContain('type="submit"');
  });

  it('PRIM-04: SegmentedControl is a radiogroup; active option is accent+white', () => {
    const out = html(
      <SegmentedControl
        ariaLabel="Layout"
        value="liquid"
        onChange={() => undefined}
        options={[
          { value: 'liquid', label: 'Liquid' },
          { value: 'workstation', label: 'Workstation' },
        ]}
      />,
    );
    expect(out).toContain('role="radiogroup"');
    expect(out).toContain('aria-checked="true"');
    expect(out).toContain('bg-[var(--accent)]');
    expect(out).toContain('text-[var(--accent-fg)]');
  });

  it('PRIM-05: Slider exposes aria-label and a live --fill percentage', () => {
    const out = html(<Slider value={25} min={0} max={50} ariaLabel="Discount" onChange={() => undefined} />);
    expect(out).toContain('type="range"');
    expect(out).toContain('aria-label="Discount"');
    expect(out).toContain('--fill:50%');
  });

  it('PRIM-06: Ring clamps to 0–100 and reflects the value', () => {
    expect(html(<Ring value={120} label="Business" />)).toContain('100%');
    expect(html(<Ring value={-5} />)).toContain('0%');
    expect(html(<Ring value={50} />)).toContain('stroke-dasharray');
  });

  it('PRIM-07: Bar renders label, display value, and width percentage', () => {
    const out = html(<Bar label="Share" value={40} max={80} display="40 of 80" tone="var(--tint-money)" />);
    expect(out).toContain('width:50%');
    expect(out).toContain('40 of 80');
    expect(out).toContain('eagle-bar');
  });

  it('PRIM-08: Row keeps icon decorative and value mono', () => {
    const out = html(<Row icon="✦" label="Sources profiled" value="3" />);
    expect(out).toContain('eagle-row-icon');
    expect(out).toContain('aria-hidden');
    expect(out).toContain('eagle-row-value');
  });

  it('PRIM-09: Stat renders label, numeral, and honest delta direction', () => {
    const up = html(<Stat label="Margin" value="25.97%" delta={2.1} />);
    expect(up).toContain('eagle-num');
    expect(up).toContain('eagle-delta-up');
    expect(html(<Stat label="Margin" value="25.97%" delta={-1.4} />)).toContain('eagle-delta-down');
  });

  it('PRIM-10: Table renders headers, aligned numeric cells, and rows', () => {
    const out = html(
      <Table
        caption="Monthly units"
        columns={[
          { key: 'category', header: 'Category' },
          { key: 'units', header: 'Units', align: 'end' },
        ]}
        rows={[{ category: 'Audio', units: 850 }]}
        getRowKey={(row) => String(row.category)}
      />,
    );
    expect(out).toContain('Monthly units');
    expect(out).toContain('scope="col"');
    expect(out).toContain('text-right');
    expect(out).toContain('Audio');
    expect(out).toContain('850');
  });

  it('PRIM-11: Chip is the neutral pill', () => {
    expect(html(<Chip>rev 1</Chip>)).toContain('eagle-chip');
  });

  it('PRIM-12: SplitHandle is a focusable separator carrying its size bounds and a hairline grip', () => {
    const out = html(<SplitHandle orientation="vertical" invert value={320} min={280} max={720} onChange={() => undefined} label="Resize the copilot" className="inset-y-0 -left-1" />);
    expect(out).toContain('role="separator"');
    expect(out).toContain('aria-orientation="vertical"');
    expect(out).toContain('aria-label="Resize the copilot"');
    expect(out).toContain('aria-valuenow="320"');
    expect(out).toContain('aria-valuemin="280"');
    expect(out).toContain('aria-valuemax="720"');
    expect(out).toContain('tabindex="0"');
    expect(out).toContain('cursor-col-resize');
    expect(out).toContain('aria-hidden="true"'); // the grip line is decorative; the name and value are the semantics
    expect(html(<SplitHandle orientation="horizontal" value={480} min={160} max={900} onChange={() => undefined} label="Resize the analysis pane" className="inset-x-0 -top-1" />)).toContain('cursor-row-resize');
  });
});
