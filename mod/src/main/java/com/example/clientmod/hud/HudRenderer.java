package com.example.clientmod.hud;

import com.example.clientmod.config.ClientConfig;
import com.example.clientmod.config.ConfigManager;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.option.KeyBinding;
import net.minecraft.text.Text;
import net.minecraft.util.math.Vec3d;

public class HudRenderer {
    private static final int MARGIN = 6;
    private static final int LINE_HEIGHT = 10;

    /** Registered against HudRenderCallback.EVENT; runs every frame after the vanilla HUD. */
    public static void render(DrawContext context, float tickDelta) {
        MinecraftClient client = MinecraftClient.getInstance();
        ClientConfig config = ConfigManager.CONFIG;
        if (!config.hudEnabled || client.player == null) return;

        int y = MARGIN;

        if (config.showFps) {
            context.drawTextWithShadow(client.textRenderer, Text.literal(client.getCurrentFps() + " FPS"), MARGIN, y, config.hudTextColor);
            y += LINE_HEIGHT;
        }

        if (config.showCoords) {
            Vec3d pos = client.player.getPos();
            String coords = String.format("XYZ: %.1f / %.1f / %.1f", pos.x, pos.y, pos.z);
            context.drawTextWithShadow(client.textRenderer, Text.literal(coords), MARGIN, y, config.hudTextColor);
            y += LINE_HEIGHT;
        }

        if (config.showKeystrokes) {
            renderKeystrokes(context, client, y, config.hudTextColor);
        }
    }

    private static void renderKeystrokes(DrawContext context, MinecraftClient client, int y, int color) {
        var options = client.options;
        StringBuilder keys = new StringBuilder();
        appendIfPressed(keys, options.forwardKey, "W");
        appendIfPressed(keys, options.leftKey, "A");
        appendIfPressed(keys, options.backKey, "S");
        appendIfPressed(keys, options.rightKey, "D");
        appendIfPressed(keys, options.jumpKey, "JUMP");

        context.drawTextWithShadow(client.textRenderer, Text.literal(keys.length() == 0 ? "-" : keys.toString()), MARGIN, y, color);
    }

    private static void appendIfPressed(StringBuilder out, KeyBinding binding, String label) {
        if (binding.isPressed()) {
            if (out.length() > 0) out.append(' ');
            out.append('[').append(label).append(']');
        }
    }
}
