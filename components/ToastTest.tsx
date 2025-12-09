import React from 'react';
import { useToast } from './UI/Toast';

/**
 * Test component to verify Toast integration
 * This component can be removed after testing
 */
const ToastTest: React.FC = () => {
  const { showSuccess, showError, showWarning, showInfo } = useToast();

  return (
    <div className="flex gap-4 p-4">
      <button
        onClick={() => showSuccess('Operação realizada com sucesso!')}
        className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
      >
        Teste Success
      </button>
      <button
        onClick={() => showError('Erro ao realizar operação')}
        className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
      >
        Teste Error
      </button>
      <button
        onClick={() => showWarning('Atenção: verifique os dados')}
        className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700"
      >
        Teste Warning
      </button>
      <button
        onClick={() => showInfo('Informação importante')}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Teste Info
      </button>
      <button
        onClick={() => {
          throw new Error('Teste de ErrorBoundary');
        }}
        className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
      >
        Teste ErrorBoundary
      </button>
    </div>
  );
};

export default ToastTest;
