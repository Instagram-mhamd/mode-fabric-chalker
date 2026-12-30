package com.shulkerguard.tooltip;

import net.minecraft.core.NonNullList;
import net.minecraft.world.inventory.tooltip.TooltipComponent;
import net.minecraft.world.item.ItemStack;

public record ShulkerTooltipData(
        NonNullList<ItemStack> items,
        int accentColorRgb,
        boolean suspicious,
        int filledSlots,
        boolean hasContainerComponent
) implements TooltipComponent {
}
