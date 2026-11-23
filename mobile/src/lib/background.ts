import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { sincronizar } from './sync';

const TAREA = 'sincronizar-widgets';

// Se define al importar el módulo (alcance global), como pide expo-task-manager.
TaskManager.defineTask(TAREA, async () => {
  try {
    await sincronizar();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/** Pide a Android refrescar los widgets en segundo plano (cada ~30 min; el sistema decide). */
export async function activarSincronizacionEnSegundoPlano() {
  const estado = await BackgroundTask.getStatusAsync();
  if (estado !== BackgroundTask.BackgroundTaskStatus.Available) {
    return;
  }
  if (!(await TaskManager.isTaskRegisteredAsync(TAREA))) {
    await BackgroundTask.registerTaskAsync(TAREA, { minimumInterval: 30 });
  }
}
