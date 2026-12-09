import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import { DialogTrigger, Modal } from './Modal';
import { Select } from './Select';
import { TextField } from './TextField';
import { ToastRegion } from './Toast';
import { toastQueue } from './toastQueue';

describe('Button', () => {
  it('can be pressed with the keyboard', async () => {
    const onPress = vi.fn<() => void>();
    render(<Button onPress={onPress}>Save</Button>);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('does nothing when disabled', async () => {
    const onPress = vi.fn<() => void>();
    render(
      <Button onPress={onPress} isDisabled>
        Save
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('TextField', () => {
  it('links the label and description to the input', () => {
    render(<TextField label="Email" description="We never share it." />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAccessibleDescription('We never share it.');
  });
});

describe('Select', () => {
  it('opens and picks an option with the keyboard', async () => {
    const onSelectionChange = vi.fn<(key: unknown) => void>();
    render(
      <Select
        label="Language"
        options={[
          { id: 'en', label: 'English' },
          { id: 'fr', label: 'Français' },
        ]}
        onSelectionChange={onSelectionChange}
      />,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    const listbox = await screen.findByRole('listbox');
    expect(listbox).toBeInTheDocument();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onSelectionChange).toHaveBeenLastCalledWith('fr');
  });
});

describe('Modal', () => {
  it('opens as a labelled dialog, closes on Escape and gives focus back', async () => {
    render(
      <DialogTrigger>
        <Button>Open</Button>
        <Modal title="Delete workflow">
          <p>Are you sure?</p>
        </Modal>
      </DialogTrigger>,
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(trigger);
    expect(
      screen.getByRole('dialog', { name: 'Delete workflow' }),
    ).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});

describe('Toast', () => {
  it('shows queued toasts and can dismiss them', async () => {
    render(<ToastRegion />);
    act(() => {
      toastQueue.add({ title: 'Saved', tone: 'success' });
    });
    expect(await screen.findByText('Saved')).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Dismiss notification' }),
    );
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });
});
