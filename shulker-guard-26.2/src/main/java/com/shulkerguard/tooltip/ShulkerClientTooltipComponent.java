package com.shulkerguard.tooltip;

import com.shulkerguard.config.ShulkerGuardConfig;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.inventory.tooltip.ClientTooltipComponent;
import net.minecraft.world.item.ItemStack;

public class ShulkerClientTooltipComponent implements ClientTooltipComponent {
    private static final int COLUMNS = 9;
    private static final int ROWS = 3;
    private static final int SLOT_SIZE = 18;
    private static final int PADDING = 5;

    private static final int GRID_WIDTH = COLUMNS * SLOT_SIZE + PADDING * 2;
    private static final int GRID_HEIGHT = ROWS * SLOT_SIZE + PADDING * 2;

    private static final int DANGER_BORDER_COLOR = 0xFFEF4444;
    private static final int DANGER_BG_COLOR = 0xEE2B1014;
    private static final int DEFAULT_BG_COLOR = 0xEE181822;
    private static final int SLOT_BG_COLOR = 0xCC0D0E14;
    private static final int SLOT_BORDER_COLOR = 0x88424658;

    private final ShulkerTooltipData data;

    public ShulkerClientTooltipComponent(ShulkerTooltipData data) {
        this.data = data;
    }

    @Override
    public int getHeight(Font font) {
        return GRID_HEIGHT + 4;
    }

    @Override
    public int getWidth(Font font) {
        return GRID_WIDTH;
    }

    @Override
    public void extractImage(Font font, int x, int y, int width, int height, GuiGraphicsExtractor graphics) {
        ShulkerGuardConfig config = ShulkerGuardConfig.get();
        int top = y + 2;

        int borderColor;
        int panelBg;
        if (data.suspicious() && config.enableScamAlerts) {
            borderColor = DANGER_BORDER_COLOR;
            panelBg = DANGER_BG_COLOR;
        } else if (config.tintBorderByShulkerColor) {
            borderColor = 0xFF000000 | data.accentColorRgb();
            panelBg = blendDarkBackground(data.accentColorRgb());
        } else {
            borderColor = 0xFF64748B;
            panelBg = DEFAULT_BG_COLOR;
        }

        // Outer container frame
        graphics.fill(x, top, x + GRID_WIDTH, top + GRID_HEIGHT, panelBg);
        graphics.outline(x, top, GRID_WIDTH, GRID_HEIGHT, borderColor);

        // Render all 27 shulker slots in a 9x3 grid
        for (int row = 0; row < ROWS; row++) {
            for (int col = 0; col < COLUMNS; col++) {
                int slotIndex = row * COLUMNS + col;
                int slotX = x + PADDING + col * SLOT_SIZE;
                int slotY = top + PADDING + row * SLOT_SIZE;

                graphics.fill(slotX, slotY, slotX + SLOT_SIZE - 1, slotY + SLOT_SIZE - 1, SLOT_BG_COLOR);
                graphics.outline(slotX, slotY, SLOT_SIZE - 1, SLOT_SIZE - 1, SLOT_BORDER_COLOR);

                if (slotIndex < data.items().size()) {
                    ItemStack stack = data.items().get(slotIndex);
                    if (!stack.isEmpty()) {
                        graphics.item(stack, slotX + 1, slotY + 1);
                        graphics.itemDecorations(font, stack, slotX + 1, slotY + 1);
                    }
                }
            }
        }
    }

    private static int blendDarkBackground(int rgb) {
        int r = Math.min(255, ((rgb >> 16) & 0xFF) / 5 + 16);
        int g = Math.min(255, ((rgb >> 8) & 0xFF) / 5 + 16);
        int b = Math.min(255, (rgb & 0xFF) / 5 + 22);
        return (0xF0 << 24) | (r << 16) | (g << 8) | b;
    }
}
