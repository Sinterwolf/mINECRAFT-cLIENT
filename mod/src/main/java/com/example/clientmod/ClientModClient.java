package com.example.clientmod;

import com.example.clientmod.gui.ClientSettingsScreen;
import com.example.clientmod.hud.HudRenderer;
import com.example.clientmod.keybind.KeyBindings;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.rendering.v1.HudRenderCallback;

public class ClientModClient implements ClientModInitializer {

    @Override
    public void onInitializeClient() {
        KeyBindings.register();
        HudRenderCallback.EVENT.register(HudRenderer::render);

        ClientTickEvents.END_CLIENT_TICK.register(client -> {
            while (KeyBindings.OPEN_SETTINGS.wasPressed()) {
                if (client.currentScreen == null) {
                    client.setScreen(new ClientSettingsScreen(null));
                }
            }
        });
    }
}
