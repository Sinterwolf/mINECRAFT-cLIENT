package com.example.clientmod.gui;

import com.example.clientmod.config.ClientConfig;
import com.example.clientmod.config.ConfigManager;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.client.gui.widget.ClickableWidget;
import net.minecraft.client.gui.widget.CyclingButtonWidget;
import net.minecraft.text.Text;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Consumer;

/**
 * Minimal tabbed settings screen: a row of tab buttons swaps which toggle
 * widgets are currently attached to the screen. Opened via
 * {@link com.example.clientmod.keybind.KeyBindings#OPEN_SETTINGS}.
 */
public class ClientSettingsScreen extends Screen {
    private enum Tab { HUD, MENU, GENERAL }

    private final Screen parent;
    private Tab activeTab = Tab.HUD;
    private final List<ClickableWidget> tabContentWidgets = new ArrayList<>();

    public ClientSettingsScreen(Screen parent) {
        super(Text.literal("Client Settings"));
        this.parent = parent;
    }

    @Override
    protected void init() {
        int tabWidth = 80;
        int tabY = 20;
        int startX = this.width / 2 - (tabWidth * 3) / 2;

        addDrawableChild(ButtonWidget.builder(Text.literal("HUD"), b -> switchTab(Tab.HUD))
                .dimensions(startX, tabY, tabWidth, 20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Menu"), b -> switchTab(Tab.MENU))
                .dimensions(startX + tabWidth, tabY, tabWidth, 20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("General"), b -> switchTab(Tab.GENERAL))
                .dimensions(startX + tabWidth * 2, tabY, tabWidth, 20).build());

        addDrawableChild(ButtonWidget.builder(Text.literal("Done"), b -> close())
                .dimensions(this.width / 2 - 50, this.height - 28, 100, 20).build());

        buildTabContent();
    }

    private void switchTab(Tab tab) {
        this.activeTab = tab;
        tabContentWidgets.forEach(this::remove);
        tabContentWidgets.clear();
        buildTabContent();
    }

    private void buildTabContent() {
        ClientConfig config = ConfigManager.CONFIG;
        int y = 55;

        switch (activeTab) {
            case HUD -> {
                addToggle("Show HUD", config.hudEnabled, v -> config.hudEnabled = v, y);
                y += 24;
                addToggle("Show FPS", config.showFps, v -> config.showFps = v, y);
                y += 24;
                addToggle("Show Coordinates", config.showCoords, v -> config.showCoords = v, y);
                y += 24;
                addToggle("Show Keystrokes", config.showKeystrokes, v -> config.showKeystrokes = v, y);
            }
            case MENU -> addToggle("Custom Main Menu", config.customMainMenuEnabled, v -> config.customMainMenuEnabled = v, y);
            case GENERAL -> {
                // Reserved for future options (e.g. HUD text color, scale).
            }
        }
    }

    private void addToggle(String label, boolean initial, Consumer<Boolean> onChange, int y) {
        CyclingButtonWidget<Boolean> widget = CyclingButtonWidget.onOffBuilder(initial)
                .build(this.width / 2 - 100, y, 200, 20, Text.literal(label), (button, value) -> onChange.accept(value));
        addDrawableChild(widget);
        tabContentWidgets.add(widget);
    }

    @Override
    public void close() {
        ConfigManager.save();
        if (this.client != null) this.client.setScreen(parent);
    }

    @Override
    public boolean shouldPause() {
        return false;
    }
}
