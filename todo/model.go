package todo

import (
	"time"

	"gorm.io/gorm"
)

type Todo struct {
	gorm.Model
	Title       string     `gorm:"type:text;not null;index"`
	Status      string     `gorm:"type:text;not null;index"`
	Description string     `gorm:"type:text"`
	DueDate     *time.Time `gorm:"index"` // nullable: which day the card belongs to
	SeriesID    string     `gorm:"type:text;index"` // which series the card belongs to
}
