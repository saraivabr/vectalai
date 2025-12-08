import React, { useState, useEffect } from 'react';
import { Workflow, getWorkflows, addWorkflow, updateWorkflow, deleteWorkflow } from '../utils/storage';
import { useRefresh } from '../contexts/RefreshContext';
import { Zap, Plus, Play, Pause, Trash2, Clock, ToggleLeft, ToggleRight, ArrowRight, CheckCircle, Circle, ChevronDown } from 'lucide-react';

interface WorkflowCreationModalProps {
  onClose: () => void;
  onWorkflowCreated: () => void;
}

const WorkflowCreationModal: React.FC<WorkflowCreationModalProps> = ({ onClose, onWorkflowCreated }) => {
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState<Workflow['trigger']>('chat_message_sent');
  const [action, setAction] = useState<Workflow['action']>('save_memory');

  const handleCreate = async () => {
    if (!name.trim()) return;

    const newWorkflow: Omit<Workflow, 'id'> = {
      name: name.trim(),
      trigger,
      action,
      enabled: true,
      createdAt: new Date().toISOString(),
    };

    await addWorkflow(newWorkflow as Workflow);
    onWorkflowCreated();
    onClose();
  };

  const getTriggerLabel = (trigger: string) => {
    switch (trigger) {
      case 'chat_message_sent': return 'Mensagem de Chat Enviada';
      case 'task_created': return 'Tarefa Criada';
      case 'task_completed': return 'Tarefa Concluída';
      default: return trigger;
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'save_memory': return 'Salvar Memória';
      case 'create_task': return 'Criar Tarefa';
      case 'send_notification': return 'Enviar Notificação';
      default: return action;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg p-6 rounded-2xl bg-[#09090B] border border-white/10 shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-white">Novo Workflow</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Nome do Workflow</label>
            <input
              type="text"
              placeholder="Ex: Salvar Memórias do Chat"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-4 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Gatilho (Trigger)</label>
            <select
              value={trigger}
              onChange={(e) => setTrigger(e.target.value as Workflow['trigger'])}
              className="w-full p-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all outline-none"
            >
              <option value="chat_message_sent">{getTriggerLabel('chat_message_sent')}</option>
              <option value="task_created">{getTriggerLabel('task_created')}</option>
              <option value="task_completed">{getTriggerLabel('task_completed')}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Ação (Action)</label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value as Workflow['action'])}
              className="w-full p-4 rounded-xl bg-white/5 border border-white/10 text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all outline-none"
            >
              <option value="save_memory">{getActionLabel('save_memory')}</option>
              <option value="create_task">{getActionLabel('create_task')}</option>
              <option value="send_notification">{getActionLabel('send_notification')}</option>
            </select>
          </div>

          <button
            onClick={handleCreate}
            className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-purple-500 to-blue-500 text-white font-medium hover:opacity-90 transition-all shadow-lg shadow-purple-500/20"
          >
            Criar Workflow
          </button>
        </div>
      </div>
    </div>
  );
};

const WorkflowsView: React.FC = () => {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [showCreationModal, setShowCreationModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'executions'>('all');
  const { refreshKey, triggerRefresh } = useRefresh();

  useEffect(() => {
    async function fetchWorkflows() {
      const workflowsData = await getWorkflows();
      setWorkflows(workflowsData as Workflow[]);
    }
    fetchWorkflows();
  }, [refreshKey]);

  const toggleWorkflow = async (id: string) => {
    const workflow = workflows.find(w => w.id === id);
    if (!workflow) return;

    await updateWorkflow(id, { enabled: !workflow.enabled });
    triggerRefresh();
  };

  const handleDeleteWorkflow = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este workflow?')) {
      await deleteWorkflow(id);
      triggerRefresh();
    }
  };

  const getTriggerLabel = (trigger: string) => {
    switch (trigger) {
      case 'chat_message_sent': return 'Mensagem de Chat Enviada';
      case 'task_created': return 'Tarefa Criada';
      case 'task_completed': return 'Tarefa Concluída';
      default: return trigger;
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'save_memory': return 'Salvar Memória';
      case 'create_task': return 'Criar Tarefa';
      case 'send_notification': return 'Enviar Notificação';
      default: return action;
    }
  };

  const getTriggerIcon = (trigger: string) => {
    switch (trigger) {
      case 'chat_message_sent':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        );
      case 'task_created':
        return <Plus className="w-5 h-5" />;
      case 'task_completed':
        return <CheckCircle className="w-5 h-5" />;
      default:
        return <Circle className="w-5 h-5" />;
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'save_memory':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
        );
      case 'create_task':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        );
      case 'send_notification':
        return (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
        );
      default:
        return <Zap className="w-5 h-5" />;
    }
  };

  const enabledWorkflows = workflows.filter(w => w.enabled);
  const maxWorkflows = 3; // Free plan limit

  return (
    <div className="flex flex-col h-full w-full mx-auto p-6 bg-[#09090B]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-white mb-2">
            <span className="text-gray-500">ESCREVE.AI /</span> workflows
          </h1>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <Zap className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-gray-300">
                Active Workflows (Free Plan) <span className="font-semibold text-white">{enabledWorkflows.length}/{maxWorkflows}</span>
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowCreationModal(true)}
          disabled={enabledWorkflows.length >= maxWorkflows}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-blue-500 text-white hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus size={16} />
          <span className="text-sm font-medium">Create Workflow</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-4 mb-6 border-b border-white/10">
        <button
          onClick={() => setActiveTab('all')}
          className={`pb-3 px-1 text-sm font-medium transition-all border-b-2 ${
            activeTab === 'all'
              ? 'text-white border-purple-500'
              : 'text-gray-400 border-transparent hover:text-gray-300'
          }`}
        >
          All Workflows
        </button>
        <button
          onClick={() => setActiveTab('executions')}
          className={`pb-3 px-1 text-sm font-medium transition-all border-b-2 ${
            activeTab === 'executions'
              ? 'text-white border-purple-500'
              : 'text-gray-400 border-transparent hover:text-gray-300'
          }`}
        >
          Executions
        </button>
      </div>

      {/* Content */}
      {activeTab === 'all' && (
        <div className="flex-1 overflow-y-auto pr-2 space-y-3">
          {workflows.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
                <Zap className="w-10 h-10 text-gray-600" />
              </div>
              <p className="text-xl font-semibold text-gray-400 mb-2">Nenhum workflow criado</p>
              <p className="text-gray-500 mb-4">Crie seu primeiro workflow para automatizar tarefas</p>
              <button
                onClick={() => setShowCreationModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-blue-500 text-white hover:opacity-90 transition-all"
              >
                <Plus size={16} />
                <span className="text-sm font-medium">Create Workflow</span>
              </button>
            </div>
          ) : (
            <>
              {/* Example Workflow (shown only if no workflows exist) */}
              {workflows.length === 0 && (
                <div className="group p-4 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                        <Zap className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-white font-medium">Save Memories from Chat Messages</h3>
                        <p className="text-xs text-gray-400">Exemplo de workflow</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="p-2 rounded-lg text-green-400 bg-green-400/10 border border-green-400/20">
                        <ToggleRight className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pl-13">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
                      {getTriggerIcon('chat_message_sent')}
                      <span className="text-xs text-gray-300">Mensagem de Chat</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-600" />
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
                      {getActionIcon('save_memory')}
                      <span className="text-xs text-gray-300">Salvar Memória</span>
                    </div>
                  </div>
                </div>
              )}

              {/* User Workflows */}
              {workflows.map((workflow, index) => (
                <div
                  key={workflow.id}
                  className="group p-4 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition-all animate-slide-up"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3 flex-1">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        workflow.enabled
                          ? 'bg-gradient-to-br from-purple-500 to-blue-500'
                          : 'bg-white/5 border border-white/10'
                      }`}>
                        <Zap className={`w-5 h-5 ${workflow.enabled ? 'text-white' : 'text-gray-600'}`} />
                      </div>
                      <div className="flex-1">
                        <h3 className={`font-medium ${workflow.enabled ? 'text-white' : 'text-gray-400'}`}>
                          {workflow.name}
                        </h3>
                        {workflow.lastExecution && (
                          <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                            <Clock className="w-3 h-3" />
                            <span>Última execução: {new Date(workflow.lastExecution).toLocaleString('pt-BR')}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleWorkflow(workflow.id!)}
                        className={`p-2 rounded-lg transition-all ${
                          workflow.enabled
                            ? 'text-green-400 bg-green-400/10 border border-green-400/20 hover:bg-green-400/20'
                            : 'text-gray-400 bg-white/5 border border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {workflow.enabled ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                      </button>
                      <button
                        onClick={() => handleDeleteWorkflow(workflow.id!)}
                        className="opacity-0 group-hover:opacity-100 p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-400/10 transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pl-13">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
                      {getTriggerIcon(workflow.trigger)}
                      <span className="text-xs text-gray-300">{getTriggerLabel(workflow.trigger)}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-600" />
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
                      {getActionIcon(workflow.action)}
                      <span className="text-xs text-gray-300">{getActionLabel(workflow.action)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {activeTab === 'executions' && (
        <div className="flex-1 overflow-y-auto pr-2">
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
              <Clock className="w-10 h-10 text-gray-600" />
            </div>
            <p className="text-xl font-semibold text-gray-400 mb-2">Nenhuma execução registrada</p>
            <p className="text-gray-500">As execuções dos workflows aparecerão aqui</p>
          </div>
        </div>
      )}

      {showCreationModal && (
        <WorkflowCreationModal
          onClose={() => setShowCreationModal(false)}
          onWorkflowCreated={() => triggerRefresh()}
        />
      )}
    </div>
  );
};

export default WorkflowsView;
