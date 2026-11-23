package expo.modules.widgetstore

import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// expo-widgets guarda las props de cada widget (incluido lo que el usuario tocó en él)
// en estas preferencias. La app las lee para subir esos cambios a Supabase.
class WidgetStoreModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WidgetStore")

    Function("getProps") { name: String ->
      val context = appContext.reactContext ?: return@Function null
      context
        .getSharedPreferences("expo.modules.widgets", Context.MODE_PRIVATE)
        .getString("__expo_widgets_${name}_props", null)
    }
  }
}
