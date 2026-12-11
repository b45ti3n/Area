import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '../test/renderApp';
import { testSummary, testWorkflow } from '../test/fakeWorkflowsApi';
import { WorkflowsError, type WorkflowsApi } from '../workflows';

const inspector = () =>
  screen.getByRole('complementary', { name: 'Node settings' });

/** Picks `option` in the dropdown labelled `label`. */
async function choose(label: string, option: string) {
  await userEvent.click(
    within(inspector()).getByRole('button', { name: new RegExp(label) }),
  );
  await userEvent.click(await screen.findByRole('option', { name: option }));
}

describe('workflows list', () => {
  it('shows each workflow as a tile that opens the builder', async () => {
    const { router } = renderApp('/workflows', {
      loggedIn: true,
      workflows: {
        list: vi.fn<WorkflowsApi['list']>(async () => [testSummary]),
      },
    });

    const tile = await screen.findByRole('article', { name: 'Mail digest' });
    expect(tile).toHaveTextContent('Gmail · New email');
    expect(tile).toHaveTextContent('Never run');
    await userEvent.click(
      within(tile).getByRole('link', { name: 'Mail digest' }),
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/workflows/wf-1'),
    );
    expect(
      await screen.findByRole('textbox', { name: 'Workflow name' }),
    ).toHaveValue('Mail digest');
  });

  it('offers to create a workflow when there is none', async () => {
    renderApp('/workflows', { loggedIn: true });
    expect(
      await screen.findByText("You don't have any workflows yet."),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /New workflow/ })).toHaveAttribute(
      'href',
      '/workflows/new',
    );
  });

  it('enables a workflow, and says which services to connect when it cannot', async () => {
    const { workflows } = renderApp('/workflows', {
      loggedIn: true,
      workflows: {
        list: vi.fn<WorkflowsApi['list']>(async () => [testSummary]),
        setEnabled: vi.fn<WorkflowsApi['setEnabled']>(async () => {
          throw new WorkflowsError('connection_required', {
            services: ['gmail'],
          });
        }),
      },
    });

    const toggle = await screen.findByRole('switch', {
      name: 'Run Mail digest',
    });
    await userEvent.click(toggle);

    expect(workflows.setEnabled).toHaveBeenCalledWith('wf-1', true);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Connect Gmail first to enable this workflow.',
    );
    expect(toggle).not.toBeChecked();
  });
});

describe('workflow builder', () => {
  it('shows the saved nodes and the settings of the one selected', async () => {
    renderApp('/workflows/wf-1', { loggedIn: true });

    const canvas = await screen.findByLabelText('Workflow canvas');
    expect(canvas).toHaveTextContent('New email');
    expect(canvas).toHaveTextContent('Send an email');
    expect(inspector()).toHaveTextContent(
      'Select a node on the canvas to set it up.',
    );
  });

  it('refuses to save an incomplete workflow and says what is missing', async () => {
    const { workflows } = renderApp('/workflows/new', { loggedIn: true });

    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));

    expect(workflows.create).not.toHaveBeenCalled();
    expect(within(inspector()).getAllByRole('alert')[0]).toHaveTextContent(
      'Fix 3 problems before saving.',
    );
    expect(inspector()).toHaveTextContent('Add at least one reaction.');
    expect(inspector()).toHaveTextContent('Choose a trigger.');
  });

  it('builds a trigger and a reaction with a mapped value, then saves', async () => {
    const { workflows, router } = renderApp('/workflows/new', {
      loggedIn: true,
    });

    await userEvent.type(
      await screen.findByRole('textbox', { name: 'Workflow name' }),
      'Mail me',
    );
    await choose('Service', 'Gmail');
    await choose('Trigger', 'New email');
    // The trigger is still selected: the new reaction hangs from it.
    await userEvent.click(
      screen.getByRole('button', { name: 'Add a reaction' }),
    );

    expect(inspector()).toHaveTextContent('Referenced as node_1');
    await choose('Service', 'Gmail');
    await choose('Reaction', 'Send an email');
    await userEvent.type(
      within(inspector()).getByRole('textbox', { name: 'To' }),
      'me@x.io',
    );
    await userEvent.type(
      within(inspector()).getByRole('textbox', { name: 'Body' }),
      'Hi',
    );
    await userEvent.click(
      within(inspector()).getByRole('button', {
        name: 'Insert a value into Subject',
      }),
    );
    await userEvent.click(
      await screen.findByRole('menuitem', { name: /trigger\.subject/ }),
    );
    expect(
      within(inspector()).getByRole('textbox', { name: 'Subject' }),
    ).toHaveValue('{{ trigger.subject }}');

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(workflows.create).toHaveBeenCalled());
    const [name, definition] = workflows.create.mock.calls[0]!;
    expect(name).toBe('Mail me');
    expect(definition.edges).toEqual([{ from: 'trigger', to: 'node_1' }]);
    expect(definition.nodes[1]).toMatchObject({
      id: 'node_1',
      type: 'reaction',
      service: 'gmail',
      reaction: 'send_email',
      params: { to: 'me@x.io', subject: '{{ trigger.subject }}', body: 'Hi' },
    });
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/workflows/wf-new'),
    );
  });

  it("shows the server's validation errors on the node's fields", async () => {
    const { workflows } = renderApp('/workflows/wf-1', {
      loggedIn: true,
      workflows: {
        replace: vi.fn<WorkflowsApi['replace']>(async () => {
          throw new WorkflowsError('workflow_invalid', {
            issues: [{ code: 'invalid_params', path: '/nodes/1/params/to' }],
          });
        }),
      },
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(workflows.replace).toHaveBeenCalledWith('wf-1', {
        name: 'Mail digest',
        version: 2,
        definition: testWorkflow.definition,
      }),
    );
    expect(
      await within(inspector()).findByText(
        "The server found problems. They're shown on the nodes.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('1 problem')).toBeInTheDocument();
  });

  it('tells the user when someone else saved in the meantime', async () => {
    renderApp('/workflows/wf-1', {
      loggedIn: true,
      workflows: {
        replace: vi.fn<WorkflowsApi['replace']>(async () => {
          throw new WorkflowsError('version_conflict');
        }),
      },
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));

    expect(await within(inspector()).findByRole('alert')).toHaveTextContent(
      'Someone saved this workflow in the meantime.',
    );
    expect(
      within(inspector()).getByRole('button', {
        name: 'Load the latest version',
      }),
    ).toBeInTheDocument();
  });

  it('deletes the workflow after confirming', async () => {
    const { workflows, router } = renderApp('/workflows/wf-1', {
      loggedIn: true,
    });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Delete' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Delete Mail digest?',
    });
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Delete workflow' }),
    );

    expect(workflows.remove).toHaveBeenCalledWith('wf-1');
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/workflows'),
    );
  });

  it('says so when the workflow does not exist', async () => {
    renderApp('/workflows/gone', {
      loggedIn: true,
      workflows: {
        get: vi.fn<WorkflowsApi['get']>(async () => {
          throw new WorkflowsError('not_found');
        }),
      },
    });

    expect(
      await screen.findByText("This workflow doesn't exist anymore."),
    ).toBeInTheDocument();
  });
});
