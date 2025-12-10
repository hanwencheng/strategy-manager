export const formatTimeToSeconds = (timeString: string): number => {
    return new Date(timeString).getTime()/1000    
}