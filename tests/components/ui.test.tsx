import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  Badge,
  Button,
  Callout,
  Card,
  Dialog,
  Disclosure,
  Drawer,
  EmptyState,
  Field,
  IconButton,
  Input,
  Kbd,
  Menu,
  Select,
  Skeleton,
  StatusChip,
  Stepper,
  Switch,
  Tabs,
  Textarea,
  Toast,
} from '../../src/components/ui/index.js';

describe('UI kit primitives', () => {
  it('renders buttons, icon buttons, cards, and status labels accessibly', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    render(
      <>
        <Button loading onClick={action}>Save</Button>
        <IconButton label="Close panel" icon={<span>×</span>} onClick={action} />
        <Card>Card content</Card>
        <StatusChip status="confirmed" />
        <Badge>Draft</Badge>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-busy', 'true');
    await user.click(screen.getByRole('button', { name: 'Close panel' }));
    expect(action).toHaveBeenCalledOnce();
    expect(screen.getByText('Card content')).toBeInTheDocument();
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
    expect(screen.getByText('Draft')).toBeInTheDocument();
  });

  it('renders empty state, skeleton and keyboard hint', () => {
    render(
      <>
        <EmptyState title="Nothing here">Start by adding a request.</EmptyState>
        <Skeleton label="Loading review" />
        <Kbd>?</Kbd>
      </>,
    );
    expect(screen.getByRole('heading', { name: 'Nothing here' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Loading review' })).toBeInTheDocument();
    expect(screen.getByText('?')).toBeInTheDocument();
  });

  it('associates form labels and descriptions and exposes a switch state', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <Field id="project-name" label="Project name" description="Use a short name." error="Name is required.">
          <Input />
        </Field>
        <Field id="details" label="Details">
          <Textarea />
        </Field>
        <Field id="category" label="Category">
          <Select><option>Website</option></Select>
        </Field>
        <Switch checked={false} onChange={onChange} label="Use AI" />
      </>,
    );
    expect(screen.getByLabelText('Project name')).toHaveAttribute('aria-describedby', 'project-name-description project-name-error');
    expect(screen.getByLabelText('Details')).toHaveAttribute('id', 'details');
    expect(screen.getByLabelText('Category')).toHaveAttribute('id', 'category');
    await user.click(screen.getByRole('switch', { name: 'Use AI' }));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('supports keyboard navigation for tabs and dropdown menus', async () => {
    const user = userEvent.setup();
    const onTabChange = vi.fn();
    const onSelect = vi.fn();
    render(
      <>
        <Tabs
          label="Sections"
          value="review"
          onChange={onTabChange}
          tabs={[{ id: 'review', label: 'Review' }, { id: 'questions', label: 'Questions' }]}
        />
        <Menu label="Options" items={[{ label: 'First action', onSelect }, { label: 'Second action', onSelect }]} />
      </>,
    );
    screen.getByRole('tab', { name: 'Review' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(onTabChange).toHaveBeenCalledWith('questions');
    expect(screen.getByRole('tab', { name: 'Questions' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Options' }));
    expect(screen.getByRole('menuitem', { name: 'First action' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Second action' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Options' })).toHaveFocus();
  });

  it('exposes progress, disclosure, callout and live toast semantics', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Stepper steps={['Review', 'Questions']} currentStep={1} />
        <Disclosure summary="More information">Details here.</Disclosure>
        <Callout title="Note">Please confirm this detail.</Callout>
        <Toast message="Saved" />
      </>,
    );
    expect(screen.getByRole('list', { name: 'Progress' }).querySelector('[aria-current="step"]')).toHaveTextContent('Questions');
    await user.click(screen.getByText('More information'));
    expect(screen.getByText('Details here.')).toBeVisible();
    expect(screen.getByRole('note')).toHaveTextContent('Please confirm this detail.');
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
  });

  it('closes native dialog and restores focus to its opener', async () => {
    const user = userEvent.setup();
    function DialogExample() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Open dialog</button>
          <Dialog open={open} title="Brief details" onClose={() => setOpen(false)}>Dialog content</Dialog>
        </>
      );
    }
    render(<DialogExample />);
    const opener = screen.getByRole('button', { name: 'Open dialog' });
    await user.click(opener);
    expect(screen.getByRole('dialog', { name: 'Brief details' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('renders a full-screen drawer and supports keyboard close', () => {
    const onClose = vi.fn();
    render(<Drawer open title="Filters" onClose={onClose}>Filter controls</Drawer>);
    const drawer = screen.getByRole('dialog', { name: 'Filters' });
    drawer.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.getByText('Filter controls')).toBeInTheDocument();
  });
});
