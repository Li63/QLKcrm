import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from './status-badge';

describe('StatusBadge', () => {
  it('renders a readable refund reversal status', () => {
    expect(renderToStaticMarkup(<StatusBadge status="REVERSED" />)).toContain('已冲正');
  });
});
