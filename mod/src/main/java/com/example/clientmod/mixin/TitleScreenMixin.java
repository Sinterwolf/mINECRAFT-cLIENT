package com.example.clientmod.mixin;

import com.example.clientmod.config.ConfigManager;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.TitleScreen;
import net.minecraft.client.gui.widget.ClickableWidget;
import net.minecraft.util.Identifier;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

import java.util.ArrayList;
import java.util.List;

/**
 * Rather than reimplementing TitleScreen#init() from scratch (fragile across
 * MC versions since every button's label/click-handler would need copying),
 * this lets vanilla build its normal widgets and then:
 *   1) draws our own texture behind everything instead of the panorama, and
 *   2) walks the resulting widget list and re-lays it out into a clean,
 *      centered vertical stack.
 *
 * NOTE: exact method names/descriptors below target Yarn mappings for MC
 * 1.20.4. If they don't resolve after a version bump, run
 * `./gradlew genSources` and re-check TitleScreen's current method names.
 */
@Mixin(TitleScreen.class)
public abstract class TitleScreenMixin {

    private static final Identifier CUSTOM_BACKGROUND =
            new Identifier("clientmod", "textures/gui/custom_title_background.png");

    @Inject(method = "render", at = @At("HEAD"))
    private void clientmod$drawCustomBackground(DrawContext context, int mouseX, int mouseY, float tickDelta, CallbackInfo ci) {
        if (!ConfigManager.CONFIG.customMainMenuEnabled) return;

        int width = context.getScaledWindowWidth();
        int height = context.getScaledWindowHeight();
        context.drawTexture(CUSTOM_BACKGROUND, 0, 0, 0, 0, width, height, width, height);
    }

    @Inject(method = "init", at = @At("TAIL"))
    private void clientmod$relayoutButtons(CallbackInfo ci) {
        if (!ConfigManager.CONFIG.customMainMenuEnabled) return;

        TitleScreen self = (TitleScreen) (Object) this;
        List<ClickableWidget> buttons = new ArrayList<>();
        for (var element : self.children()) {
            if (element instanceof ClickableWidget widget) {
                buttons.add(widget);
            }
        }

        int centerX = self.width / 2;
        int startY = self.height / 4 + 48;
        int spacing = 24;

        for (int i = 0; i < buttons.size(); i++) {
            ClickableWidget button = buttons.get(i);
            button.setWidth(200);
            button.setX(centerX - 100);
            button.setY(startY + i * spacing);
        }
    }
}
