// Test file for autoAssignTask feature
// Run with: npm test or jest

import { renderHook, act } from '@testing-library/react';
import { useTaskManager } from '../taskManager';

describe('TaskManager - autoAssignTask', () => {
  describe('Priority Detection', () => {
    it('should detect high priority from "urgente" keyword', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Tarefa urgente para cliente',
          description: '',
          importance: undefined as any,
          projectId: undefined,
          status: 'todo',
        });

        expect(task.importance).toBe('high');
      });
    });

    it('should detect high priority from "crítico" keyword', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Bug crítico no sistema',
          description: '',
          importance: undefined as any,
          projectId: undefined,
          status: 'todo',
        });

        expect(task.importance).toBe('high');
      });
    });

    it('should detect low priority from "quando puder" keyword', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Limpar código quando puder',
          description: '',
          importance: undefined as any,
          projectId: undefined,
          status: 'todo',
        });

        expect(task.importance).toBe('low');
      });
    });

    it('should detect medium priority from "importante" keyword', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Tarefa importante',
          description: '',
          importance: undefined as any,
          projectId: undefined,
          status: 'todo',
        });

        expect(task.importance).toBe('medium');
      });
    });

    it('should default to medium priority when no keywords found', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Tarefa genérica',
          description: '',
          importance: undefined as any,
          projectId: undefined,
          status: 'todo',
        });

        expect(task.importance).toBe('medium');
      });
    });
  });

  describe('Due Date Inference', () => {
    it('should detect "hoje" and set due date to today', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Fazer isso hoje',
          description: '',
          importance: 'medium',
          projectId: undefined,
          status: 'todo',
        });

        const today = new Date().toISOString().split('T')[0];
        const taskDate = task.dueDate?.split('T')[0];
        expect(taskDate).toBe(today);
      });
    });

    it('should detect "amanhã" and set due date to tomorrow', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Fazer isso amanhã',
          description: '',
          importance: 'medium',
          projectId: undefined,
          status: 'todo',
        });

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];
        const taskDate = task.dueDate?.split('T')[0];
        expect(taskDate).toBe(tomorrowStr);
      });
    });

    it('should detect "em 3 dias" and set due date correctly', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Fazer em 3 dias',
          description: '',
          importance: 'medium',
          projectId: undefined,
          status: 'todo',
        });

        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 3);
        const futureDateStr = futureDate.toISOString().split('T')[0];
        const taskDate = task.dueDate?.split('T')[0];
        expect(taskDate).toBe(futureDateStr);
      });
    });

    it('should detect "próxima semana" and set due date to next week', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Fazer próxima semana',
          description: '',
          importance: 'medium',
          projectId: undefined,
          status: 'todo',
        });

        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        const nextWeekStr = nextWeek.toISOString().split('T')[0];
        const taskDate = task.dueDate?.split('T')[0];
        expect(taskDate).toBe(nextWeekStr);
      });
    });

    it('should return undefined when no date keyword found', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Tarefa sem prazo',
          description: '',
          importance: 'medium',
          projectId: undefined,
          status: 'todo',
        });

        expect(task.dueDate).toBeUndefined();
      });
    });
  });

  describe('Project Suggestion', () => {
    it('should suggest "work" project for "reunião" keyword', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Reunião com cliente',
          description: '',
          importance: 'medium',
          projectId: undefined,
          status: 'todo',
        });

        expect(task.projectId).toBe('work');
      });
    });

    it('should suggest "finance" project for "pagamento" keyword', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Fazer pagamento da conta',
          description: '',
          importance: 'medium',
          projectId: undefined,
          status: 'todo',
        });

        expect(task.projectId).toBe('finance');
      });
    });

    it('should suggest "health" project for "médico" keyword', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Consulta médico',
          description: '',
          importance: 'medium',
          projectId: undefined,
          status: 'todo',
        });

        expect(task.projectId).toBe('health');
      });
    });

    it('should suggest "study" project for "curso" keyword', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Terminar curso de React',
          description: '',
          importance: 'medium',
          projectId: undefined,
          status: 'todo',
        });

        expect(task.projectId).toBe('study');
      });
    });

    it('should return undefined when no project keyword found', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Tarefa genérica',
          description: '',
          importance: 'medium',
          projectId: undefined,
          status: 'todo',
        });

        expect(task.projectId).toBeUndefined();
      });
    });
  });

  describe('Combined Detection', () => {
    it('should detect all attributes from complex task title', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Reunião urgente com cliente amanhã',
          description: 'Apresentação importante do projeto',
          importance: undefined as any,
          projectId: undefined,
          status: 'todo',
        });

        expect(task.importance).toBe('high'); // "urgente"
        expect(task.projectId).toBe('work'); // "reunião" + "cliente"

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];
        const taskDate = task.dueDate?.split('T')[0];
        expect(taskDate).toBe(tomorrowStr); // "amanhã"
      });
    });

    it('should respect pre-set values and not override them', () => {
      const { result } = renderHook(() => useTaskManager());

      act(() => {
        const task = result.current.autoAssignTask({
          title: 'Tarefa urgente',
          description: '',
          importance: 'low', // Pre-set to low
          projectId: 'custom-project', // Pre-set project
          status: 'todo',
          dueDate: '2025-12-31', // Pre-set date
        });

        // Should not override pre-set values
        expect(task.importance).toBe('low');
        expect(task.projectId).toBe('custom-project');
        expect(task.dueDate).toBe('2025-12-31');
      });
    });
  });
});
