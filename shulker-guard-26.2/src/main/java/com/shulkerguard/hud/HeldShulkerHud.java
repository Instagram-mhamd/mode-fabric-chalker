package com.shulkerguard.hud;

import com.shulkerguard.ShulkerGuardClient;
import com.shulkerguard.config.ShulkerGuardConfig;
import com.shulkerguard.data.ShulkerInspection;
import net.fabricmc.fabric.api.client.rendering.v1.hud.HudElementRegistry;
import net.fabricmc.fabric.api.client.rendering.v1.hud.VanillaHudElements;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;

public final class HeldShulkerHud {
    private static final int COLUMNS = 9;
    private static final int ROWS = 3;
    private static final int SLOT_SIZE = 18;
    private static final int PADDING = 5;
    private static final int HEADER_HEIGHT = 13;

    private static final int PANEL_WIDTH = COLUMNS * SLOT_SIZE + PADDING * 2;
    private static final int PANEL_HEIGHT = HEADER_HEIGHT + ROWS * SLOT_SIZE + PADDING * 2;

    private HeldShulkerHud() {
    }

    public static void register() {
        HudElementRegistry.attachElementBefore(
                VanillaHudElements.CHAT,
                Identifier.parse(ShulkerGuardClient.MOD_ID + ":held_shulker_hud"),
                HeldShulkerHud::extractHud
        );
    }

    private static void extractHud(GuiGraphicsExtractor graphics, DeltaTracker deltaTracker) {
        ShulkerGuardConfig config = ShulkerGuardConfig.get();
        if (!config.enableHeldHudPreview) {
            return;
        }

        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.gui.screen() != null || mc.gui.hud.isHidden()) {
            return;
        }

        ItemStack held = mc.player.getMainHandItem();
        if (!ShulkerInspection.isShulkerBox(held)) {
            held = mc.player.getOffhandItem();
            if (!ShulkerInspection.isShulkerBox(held)) {
                return;
            }
        }

        ShulkerInspection.InspectionResult result = ShulkerInspection.inspect(held);
        if (!result.hasContainerComponent() && !config.showEmptyNotice) {
            return;
        }

        Font font = mc.font;
        int screenWidth = mc.getWindow().getGuiScaledWidth();
        int screenHeight = mc.getWindow().getGuiScaledHeight();

        int x = screenWidth - PANEL_WIDTH - 10;
        int y = screenHeight - PANEL_HEIGHT - 10;

        int borderColor;
        int bgColor;
        if (result.isSuspicious() && config.enableScamAlerts) {
            borderColor = 0xFFEF4444;
            bgColor = 0xE62B1014;
        } else if (config.tintBorderByShulkerColor) {
            borderColor = 0xFF000000 | result.accentColorRgb();
            bgColor = 0xE612141E;
        } else {
            borderColor = 0xFF64748B;
            bgColor = 0xE612141E;
        }

        graphics.fill(x, y, x + PANEL_WIDTH, y + PANEL_HEIGHT, bgColor);
        graphics.outline(x, y, PANEL_WIDTH, PANEL_HEIGHT, borderColor);

        String titleStr = held.getHoverName().getString();
        if (titleStr.length() > 22) {
            titleStr = titleStr.substring(0, 21) + "…";
        }
        titleStr = com.shulkerguard.util.ArabicTextFixer.fixIfNeeded(titleStr);
        int titleColor = result.isSuspicious() && config.enableScamAlerts ? 0xFFFCA5A5 : 0xFFF1F5F9;
        graphics.text(font, Component.literal(titleStr), x + PADDING, y + 4, titleColor, true);

        int gridTop = y + HEADER_HEIGHT + 2;
        for (int row = 0; row < ROWS; row++) {
            for (int col = 0; col < COLUMNS; col++) {
                int slotIndex = row * COLUMNS + col;
                int slotX = x + PADDING + col * SLOT_SIZE;
                int slotY = gridTop + row * SLOT_SIZE;

                graphics.fill(slotX, slotY, slotX + SLOT_SIZE - 1, slotY + SLOT_SIZE - 1, 0xCC0B0D12);
                graphics.outline(slotX, slotY, SLOT_SIZE - 1, SLOT_SIZE - 1, 0x77424658);

                ItemStack stack = result.items().get(slotIndex);
                if (!stack.isEmpty()) {
                    graphics.item(stack, slotX + 1, slotY + 1);
                    graphics.itemDecorations(font, stack, slotX + 1, slotY + 1);
                }
            }
        }
    }
}
